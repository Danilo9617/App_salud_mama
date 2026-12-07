import { useState, useMemo } from 'react';
import {
  HeartPulse,
  Droplets,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sunrise,
  Sun,
  Moon,
  Smile,
  FileText,
  Pencil,
  Trash2
} from 'lucide-react';
import {
  normalizeLocalDay,
  formatDayLabel,
  diffDaysFromToday,
  evaluateGlucose,
  isRecordAttentionNeeded
} from '../utils/healthUtils';
import { getUserTheme } from '../utils/themeConfig';

function formatMoodDisplay(animo, isPapa) {
  if (!animo) return '';
  if (animo === 'Cansada') return isPapa ? 'Cansado' : 'Cansada';
  if (animo === 'Mareada') return isPapa ? 'Mareado' : 'Mareada';
  return animo;
}

function GlucoseChart({ points, theme }) {
  if (!points || points.length === 0) return null;

  const ordered = [...points].reverse();
  const width = 320;
  const height = 152;
  const padX = 28;
  const padTop = 26;
  const padBottom = 30;

  const values = ordered.map((p) => Number(p.glucosa));
  const minVal = Math.min(...values, 70);
  const maxVal = Math.max(...values, 160);
  const range = Math.max(maxVal - minVal, 20);

  const getX = (idx) => {
    if (ordered.length === 1) return width / 2;
    return padX + (idx * (width - padX * 2)) / (ordered.length - 1);
  };

  const getY = (val) => {
    const ratio = (val - minVal) / range;
    return height - padBottom - ratio * (height - padTop - padBottom);
  };

  const ref140Y = getY(140);
  const strokeColor = theme.chartStroke;

  const coords = ordered.map((p, idx) => {
    const val = Number(p.glucosa);
    const evalRes = evaluateGlucose(val, p.condicionGlucosa);
    const isFasting = String(p.condicionGlucosa || '').toLowerCase().includes('ayuna');
    return {
      x: getX(idx),
      y: getY(val),
      val,
      label: formatDayLabel(p.dayKey),
      isFasting,
      isOutOfRange: Boolean(evalRes && evalRes.level !== 'normal')
    };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padBottom} L ${coords[0].x.toFixed(1)} ${height - padBottom} Z`
      : '';

  return (
    <div className={`p-3 border ${theme.chartBox}`}>
      <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5 px-1">
        <span
          className={`text-xs font-bold ${
            theme.isPapa ? 'text-amber-900' : 'text-[#1f4d3a]'
          }`}
        >
          Evolución de glucosa (mg/dL)
        </span>
        <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: strokeColor }}
            />
            Ayunas
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full border-2 bg-white inline-block"
              style={{ borderColor: strokeColor }}
            />
            Post-comida
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
            Fuera de meta
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Gráfica de evolución de glucosa en mg/dL"
        className="w-full h-36 overflow-visible"
      >
        <defs>
          <linearGradient id="glucoseFillWarm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.2" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {ref140Y >= padTop && ref140Y <= height - padBottom && (
          <line
            x1={padX - 8}
            y1={ref140Y.toFixed(1)}
            x2={width - padX + 8}
            y2={ref140Y.toFixed(1)}
            stroke="#94a3b8"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {areaPath && <path d={areaPath} fill="url(#glucoseFillWarm)" />}

        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, idx) => {
          const pointStroke = c.isOutOfRange ? '#e11d48' : strokeColor;
          const pointFill = c.isOutOfRange
            ? '#e11d48'
            : c.isFasting
            ? strokeColor
            : '#ffffff';

          return (
            <g key={idx}>
              <circle
                cx={c.x.toFixed(1)}
                cy={c.y.toFixed(1)}
                r="5.5"
                fill={pointFill}
                stroke={pointStroke}
                strokeWidth="2.8"
              />
              <text
                x={c.x.toFixed(1)}
                y={(c.y - 10).toFixed(1)}
                textAnchor="middle"
                className={`font-bold text-xs ${
                  c.isOutOfRange ? 'fill-rose-700' : 'fill-zinc-800'
                }`}
              >
                {c.val}
              </text>
              <text
                x={c.x.toFixed(1)}
                y={height - 8}
                textAnchor="middle"
                className="fill-zinc-600 font-medium text-xs capitalize"
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function SummaryView({
  records = [],
  config,
  activeUser = 'Mamá',
  onEditRecord,
  onDeleteRecord
}) {
  const [range, setRange] = useState('7');
  const [editMode, setEditMode] = useState(false);
  const theme = useMemo(() => getUserTheme(activeUser), [activeUser]);
  const isPapa = theme.isPapa;

  const allNormalized = useMemo(() => {
    return records
      .map((r) => ({
        ...r,
        dayKey: normalizeLocalDay(r.fecha)
      }))
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  }, [records]);

  const normalizedRecords = useMemo(() => {
    if (range === 'all') return allNormalized;
    const maxDays = Number(range);
    return allNormalized.filter((r) => {
      const diff = diffDaysFromToday(r.dayKey);
      return diff !== null && diff <= maxDays;
    });
  }, [allNormalized, range]);

  const rangeLabel =
    range === '7' ? 'Últimos 7 días' : range === '30' ? 'Últimos 30 días' : 'Historial completo';

  const dailyGroups = useMemo(() => {
    const map = new Map();
    normalizedRecords.forEach((r) => {
      if (!r.dayKey) return;
      if (!map.has(r.dayKey)) {
        map.set(r.dayKey, {
          dayKey: r.dayKey,
          label: formatDayLabel(r.dayKey),
          items: []
        });
      }
      map.get(r.dayKey).items.push(r);
    });

    return Array.from(map.values())
      .sort((a, b) => b.dayKey.localeCompare(a.dayKey))
      .map((group) => {
        const count = group.items.length;
        const avgSys = Math.round(
          group.items.reduce((acc, x) => acc + Number(x.sistolica || 0), 0) / count
        );
        const avgDia = Math.round(
          group.items.reduce((acc, x) => acc + Number(x.diastolica || 0), 0) / count
        );
        return { ...group, count, avgSys, avgDia };
      });
  }, [normalizedRecords]);

  const shiftStats = useMemo(() => {
    const shifts = [
      {
        key: 'Mañana',
        label: 'Mañana',
        icon: Sunrise,
        accent: 'text-amber-900 bg-amber-50 border-amber-200'
      },
      {
        key: 'Tarde',
        label: 'Tarde',
        icon: Sun,
        accent: 'text-orange-900 bg-orange-50 border-orange-200'
      },
      {
        key: 'Noche',
        label: 'Noche',
        icon: Moon,
        accent: 'text-zinc-800 bg-zinc-100 border-zinc-300'
      }
    ];

    return shifts.map((s) => {
      const items = normalizedRecords.filter(
        (r) => (r.jornada || '').toLowerCase() === s.key.toLowerCase()
      );
      if (!items.length) return { ...s, count: 0, avgSys: null, avgDia: null };
      const avgSys = Math.round(
        items.reduce((acc, x) => acc + Number(x.sistolica || 0), 0) / items.length
      );
      const avgDia = Math.round(
        items.reduce((acc, x) => acc + Number(x.diastolica || 0), 0) / items.length
      );
      return { ...s, count: items.length, avgSys, avgDia };
    });
  }, [normalizedRecords]);

  const bpStats = useMemo(() => {
    if (!normalizedRecords.length) return null;
    const total = normalizedRecords.length;
    const avgSys = Math.round(
      normalizedRecords.reduce((s, r) => s + Number(r.sistolica || 0), 0) / total
    );
    const avgDia = Math.round(
      normalizedRecords.reduce((s, r) => s + Number(r.diastolica || 0), 0) / total
    );
    const controlledCount = normalizedRecords.filter(
      (r) =>
        Number(r.sistolica) <= (config?.targetSys || 139) &&
        Number(r.diastolica) <= (config?.targetDia || 89)
    ).length;

    return {
      total,
      daysCount: dailyGroups.length,
      avgSys,
      avgDia,
      controlledPct: Math.round((controlledCount / total) * 100)
    };
  }, [normalizedRecords, dailyGroups, config]);

  const moodStats = useMemo(() => {
    if (!normalizedRecords.length) return null;
    const total = normalizedRecords.length;

    const categories = [
      {
        id: 'Bien',
        label: 'Se sintió bien',
        emoji: '😊',
        barColor: isPapa ? 'bg-[#1e293b]' : 'bg-[#1f4d3a]'
      },
      {
        id: 'Cansada',
        label: isPapa ? 'Cansado / flojo' : 'Cansada / floja',
        emoji: '😔',
        barColor: 'bg-amber-600'
      },
      {
        id: 'Dolor',
        label: 'Con dolor / cabeza',
        emoji: '🤕',
        barColor: 'bg-[#b85224]'
      },
      {
        id: 'Mareada',
        label: isPapa ? 'Mareado' : 'Mareada',
        emoji: '😵‍💫',
        barColor: 'bg-rose-600'
      }
    ];

    const breakdown = categories.map((cat) => {
      const count = normalizedRecords.filter((r) => r.animo === cat.id).length;
      const pct = Math.round((count / total) * 100);
      return { ...cat, count, pct };
    });

    return { total, wellPct: breakdown[0].pct, breakdown };
  }, [normalizedRecords, isPapa]);

  const glucoseStats = useMemo(() => {
    const gRecords = normalizedRecords.filter((r) => r.glucosa && Number(r.glucosa) > 0);
    if (!gRecords.length) return null;

    const latest = gRecords[0];
    const daysSince = diffDaysFromToday(latest.dayKey);
    const avg = Math.round(
      gRecords.reduce((s, r) => s + Number(r.glucosa), 0) / gRecords.length
    );

    return {
      latest,
      daysSince,
      avg,
      total: gRecords.length,
      recent: gRecords.slice(0, 8),
      status: evaluateGlucose(Number(latest.glucosa), latest.condicionGlucosa)
    };
  }, [normalizedRecords]);

  const handleExportPDF = () => {
    if (!allNormalized.length) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor permite las ventanas emergentes para generar el PDF.');
      return;
    }

    const accentColor = theme.accentColorHex;
    const todayFormatted = new Date().toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const rowsHtml = allNormalized
      .map(
        (r) => `
        <tr>
          <td>${r.dayKey || r.fecha || ''}</td>
          <td>${r.hora || ''} (${r.jornada || ''})</td>
          <td><strong>${r.sistolica}/${r.diastolica}</strong> mmHg</td>
          <td>${r.pulso ? `${r.pulso} lpm` : '-'}</td>
          <td>${r.glucosa ? `${r.glucosa} mg/dL (${r.condicionGlucosa || ''})` : '-'}</td>
          <td>${formatMoodDisplay(r.animo, isPapa)}</td>
          <td>${r.estadoAlerta || 'Controlada'}${r.motivoAlerta ? `<br/><small style="color:#be123c;">Motivo: ${r.motivoAlerta}</small>` : ''}</td>
        </tr>`
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Reporte de Salud - ${activeUser}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; padding: 24px; max-width: 820px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid ${accentColor}; padding-bottom: 12px; margin-bottom: 20px; }
          .header h1 { margin: 0; color: ${accentColor}; font-size: 24px; }
          .header p { margin: 4px 0 0; font-size: 13px; color: #64748b; }
          .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 22px; }
          .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #f8fafc; }
          .card .label { font-size: 11px; font-weight: 700; color: #64748b; }
          .card .value { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: ${accentColor}; color: white; text-align: left; padding: 8px 10px; font-weight: 700; }
          td { border-bottom: 1px solid #e2e8f0; padding: 7px 10px; vertical-align: top; }
          tr:nth-child(even) td { background: #f8fafc; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>Reporte Médico · ${activeUser}</h1>
            <p>Control diario de Tensión Arterial y Glucosa</p>
          </div>
          <div style="text-align:right; font-size:12px; color:#475569;">
            Generado el ${todayFormatted}<br/>
            Total de tomas: <strong>${allNormalized.length}</strong>
          </div>
        </div>

        <div class="cards">
          <div class="card">
            <div class="label">Promedio Tensión (${rangeLabel})</div>
            <div class="value">${bpStats ? `${bpStats.avgSys}/${bpStats.avgDia} mmHg` : '-'}</div>
          </div>
          <div class="card">
            <div class="label">Tomas en Meta</div>
            <div class="value">${bpStats ? `${bpStats.controlledPct}%` : '-'}</div>
          </div>
          <div class="card">
            <div class="label">Promedio Azúcar</div>
            <div class="value">${glucoseStats ? `${glucoseStats.avg} mg/dL` : 'Sin tomas'}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Hora / Jornada</th>
              <th>Tensión</th>
              <th>Pulso</th>
              <th>Azúcar</th>
              <th>Ánimo</th>
              <th>Estado / Observación</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const confirmAndDelete = (record) => {
    if (!onDeleteRecord) return;
    const confirmed = window.confirm(
      `¿Seguro que quieres borrar la toma de ${record.sistolica}/${record.diastolica} (${record.hora})?`
    );
    if (confirmed) {
      onDeleteRecord(record.id);
    }
  };

  if (!allNormalized.length) {
    return (
      <div className={`${theme.cardSurface} p-6 text-center mt-2`}>
        <p className="text-lg font-bold text-zinc-800">
          Aún no hay registros para {activeUser}
        </p>
        <p className="text-zinc-600 mt-1 text-sm">
          Cuando anote la primera toma en Registrar, aquí aparecerá el resumen.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      {/* PERIODO + SACAR PDF */}
      <div className={`${theme.cardSurface} p-3.5 space-y-3`}>
        <div
          role="group"
          aria-label="Filtrar periodo de tiempo"
          className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl ${
            isPapa ? 'bg-zinc-100' : 'bg-[#e5dcc8]'
          }`}
        >
          {[
            { id: '7', label: '7 días' },
            { id: '30', label: '30 días' },
            { id: 'all', label: 'Todas' }
          ].map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(opt.id)}
                className={`min-h-[44px] py-2 rounded-lg text-sm font-bold transition-colors ${
                  active ? theme.navActive : 'text-zinc-700 hover:text-zinc-950'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-1 gap-2">
          <div>
            <p className="text-xs font-medium text-zinc-600">{rangeLabel}</p>
            <p className="text-sm font-bold text-zinc-900">
              {normalizedRecords.length}{' '}
              {normalizedRecords.length === 1 ? 'toma en este periodo' : 'tomas en este periodo'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportPDF}
            className="min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-[#b45309] hover:bg-[#92400e] flex items-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            Sacar PDF
          </button>
        </div>
      </div>

      {!normalizedRecords.length ? (
        <div className={`${theme.cardSurface} p-6 text-center`}>
          <p className="text-base font-bold text-zinc-800">
            No hay tomas registradas en {rangeLabel.toLowerCase()}.
          </p>
          <button
            type="button"
            onClick={() => setRange('all')}
            className="mt-3 min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold underline text-zinc-900"
          >
            Ver todas las tomas ({allNormalized.length})
          </button>
        </div>
      ) : (
        <>
          {/* BLOQUE 1: TENSIÓN ARTERIAL */}
          <section className={`${theme.cardSurface} p-5 space-y-4`}>
            <h2 className={`text-lg flex items-center gap-2 ${theme.sectionTitle}`}>
              <HeartPulse className="w-5 h-5 shrink-0" aria-hidden="true" />
              Tensión de {activeUser}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-3.5 border border-zinc-200 bg-zinc-50">
                <p className="text-xs font-semibold text-zinc-600">
                  Promedio ({range === 'all' ? 'total' : `${range}d`})
                </p>
                <p className="text-2xl font-bold mt-1 text-zinc-900">
                  {bpStats.avgSys}/{bpStats.avgDia}
                </p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  mmHg, {bpStats.total} tomas
                </p>
              </div>

              <div className="rounded-2xl p-3.5 border border-emerald-200 bg-emerald-50/70">
                <p className="text-xs font-semibold text-zinc-700">En meta</p>
                <p className="text-2xl font-bold mt-1 text-emerald-900">
                  {bpStats.controlledPct}%
                </p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Hasta {config?.targetSys || 139}/{config?.targetDia || 89}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-zinc-600 mb-2">
                Promedio según momento del día
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {shiftStats.map((sh) => {
                  const Icon = sh.icon;
                  return (
                    <div
                      key={sh.key}
                      className="rounded-xl p-3 border border-zinc-200 bg-zinc-50/70 text-center flex flex-col items-center justify-between"
                    >
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-lg border ${sh.accent}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        {sh.label}
                      </span>

                      {sh.count > 0 ? (
                        <>
                          <p className="text-base font-bold text-zinc-900 mt-2">
                            {sh.avgSys}/{sh.avgDia}
                          </p>
                          <p className="text-xs text-zinc-600">
                            {sh.count} {sh.count === 1 ? 'toma' : 'tomas'}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-zinc-500 my-2.5">Sin tomas</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-zinc-600 mb-2 flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                Promedio por día ({dailyGroups.length} {dailyGroups.length === 1 ? 'día' : 'días'})
              </h3>
              <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 overflow-hidden bg-white">
                {dailyGroups.slice(0, range === '7' ? 7 : 15).map((day) => {
                  const isHigh =
                    day.avgSys > (config?.targetSys || 139) ||
                    day.avgDia > (config?.targetDia || 89);
                  return (
                    <div
                      key={day.dayKey}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <div>
                        <span className="font-semibold text-zinc-800 capitalize">{day.label}</span>
                        {day.count > 1 && (
                          <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            {day.count} tomas
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold text-base ${
                            isHigh ? 'text-rose-700' : 'text-zinc-900'
                          }`}
                        >
                          {day.avgSys}/{day.avgDia}
                        </span>
                        {isHigh ? (
                          <AlertTriangle className="w-4 h-4 text-rose-600" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BLOQUE 2: ÁNIMO */}
          {moodStats && (
            <section className={`${theme.cardSurface} p-5 space-y-4`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-lg flex items-center gap-2 ${theme.sectionTitle}`}>
                  <Smile className="w-5 h-5 shrink-0" aria-hidden="true" />
                  Estado de ánimo
                </h2>
                <span className="text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-1 rounded-xl">
                  {moodStats.wellPct}% bien
                </span>
              </div>

              <div className="space-y-3">
                {moodStats.breakdown.map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-zinc-800 flex items-center gap-2">
                        <span className="text-base" aria-hidden="true">
                          {m.emoji}
                        </span>
                        <span>{m.label}</span>
                      </span>
                      <span className="font-bold text-zinc-600 text-xs">
                        {m.count} ({m.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${m.barColor}`}
                        style={{ width: `${m.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BLOQUE 3: GLUCOSA */}
          <section className={`${theme.cardSurface} p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className={`text-lg flex items-center gap-2 ${theme.sectionTitle}`}>
                <Droplets className="w-5 h-5 shrink-0" aria-hidden="true" />
                Azúcar (Glucosa)
              </h2>
              {glucoseStats && (
                <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-2.5 py-1 rounded-xl">
                  {glucoseStats.total} {glucoseStats.total === 1 ? 'toma' : 'tomas'}
                </span>
              )}
            </div>

            {!glucoseStats ? (
              <p className="text-sm text-zinc-600 bg-zinc-50 p-4 rounded-xl border border-zinc-200">
                No hay mediciones de glucosa en este periodo para {activeUser}.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl p-3.5 border border-zinc-200 bg-zinc-50">
                    <p className="text-xs font-semibold text-zinc-600">Última toma</p>
                    <p className="text-2xl font-bold mt-1 text-zinc-900">
                      {glucoseStats.latest.glucosa}{' '}
                      <span className="text-xs font-semibold text-zinc-600">mg/dL</span>
                    </p>
                    {glucoseStats.status && (
                      <span
                        className={`inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-md border ${glucoseStats.status.badgeColor}`}
                      >
                        {glucoseStats.status.label}
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl p-3.5 border border-zinc-200 bg-white">
                    <p className="text-xs font-semibold text-zinc-600">Promedio azúcar</p>
                    <p className="text-2xl font-bold text-zinc-900 mt-1">
                      {glucoseStats.avg}{' '}
                      <span className="text-xs font-semibold text-zinc-600">mg/dL</span>
                    </p>
                    <p className="text-xs text-zinc-600 mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {glucoseStats.daysSince === 0
                        ? 'Medida hoy'
                        : glucoseStats.daysSince === 1
                        ? 'Hace 1 día'
                        : `Hace ${glucoseStats.daysSince} días`}
                    </p>
                  </div>
                </div>

                <GlucoseChart points={glucoseStats.recent} theme={theme} />

                <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 overflow-hidden bg-white">
                  {glucoseStats.recent.map((item) => {
                    const st = evaluateGlucose(Number(item.glucosa), item.condicionGlucosa);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between px-3.5 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-zinc-800 text-sm capitalize">
                            {formatDayLabel(item.dayKey)}
                            {item.hora ? `, ${item.hora}` : ''}
                          </p>
                          <p className="text-xs text-zinc-600">
                            {item.condicionGlucosa || 'Sin especificar momento'}
                          </p>
                        </div>
                        {st && (
                          <span
                            className={`font-bold text-sm px-2.5 py-1 rounded-xl border ${st.badgeColor}`}
                          >
                            {item.glucosa} mg/dL
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* BLOQUE 4: HISTORIAL */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-sm font-bold text-zinc-700">
                Historial de tomas ({normalizedRecords.length})
              </h2>
              <button
                type="button"
                aria-pressed={editMode}
                onClick={() => setEditMode((prev) => !prev)}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                  editMode
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white/80 hover:bg-white text-zinc-800 border-zinc-300'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                {editMode ? 'Listo' : 'Editar / Borrar'}
              </button>
            </div>

            {normalizedRecords.slice(0, range === 'all' ? 50 : 25).map((r) => {
              const needsAttention = isRecordAttentionNeeded(r, config);
              return (
                <div
                  key={r.id}
                  className={`history-card ${theme.cardSurface} p-4 ${
                    editMode ? 'space-y-3' : ''
                  } ${needsAttention ? 'border-l-4 border-l-rose-600' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-bold text-zinc-900 text-sm capitalize">
                        {formatDayLabel(r.dayKey)}, {r.hora} ({r.jornada})
                      </p>
                      <p className="text-xs text-zinc-600">
                        Ánimo: {formatMoodDisplay(r.animo, isPapa)}
                        {r.pulso ? `, pulso ${r.pulso}` : ''}
                        {r.glucosa ? `, azúcar ${r.glucosa} mg/dL` : ''}
                      </p>
                      {r.motivoAlerta && (
                        <p className="text-xs font-bold text-rose-700 pt-0.5">
                          Motivo: {r.motivoAlerta}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-lg font-bold ${
                          needsAttention ? 'text-rose-700' : 'text-zinc-900'
                        }`}
                      >
                        {r.sistolica}/{r.diastolica}
                      </p>
                      <span className="text-xs font-semibold text-zinc-600">
                        {r.estadoAlerta || 'Controlada'}
                      </span>
                    </div>
                  </div>

                  {editMode && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-200/80">
                      <button
                        type="button"
                        onClick={() => onEditRecord && onEditRecord(r)}
                        className="min-h-[44px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmAndDelete(r)}
                        className="min-h-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}