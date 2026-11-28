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
  FileText
} from 'lucide-react';
import { LeafCornerBadge } from './ThemeDecorations';

function normalizeLocalDay(rawFecha) {
  if (!rawFecha) return '';
  const str = String(rawFecha).trim();

  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return str;
}

function formatDayLabel(ymd) {
  if (!ymd || !ymd.includes('-')) return ymd;
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short'
  });
}

function diffDaysFromToday(ymd) {
  if (!ymd || !ymd.includes('-')) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - target) / (1000 * 60 * 60 * 24));
}

function formatMoodDisplay(animo, isPapa) {
  if (!animo) return '';
  if (animo === 'Cansada') return isPapa ? 'Cansado' : 'Cansada';
  if (animo === 'Mareada') return isPapa ? 'Mareado' : 'Mareada';
  return animo;
}

function classifyGlucose(val, condicion = '') {
  const isFasting = condicion.toLowerCase().includes('ayuna');
  if (isFasting) {
    if (val < 100) return { label: 'Normal (Ayunas)', color: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
    if (val <= 125) return { label: 'Elevada (Ayunas)', color: 'text-amber-800 bg-amber-50 border-amber-200' };
    return { label: 'Alta (Ayunas)', color: 'text-rose-800 bg-rose-50 border-rose-200' };
  }
  if (val < 140) return { label: 'Normal', color: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
  if (val <= 199) return { label: 'Elevada', color: 'text-amber-800 bg-amber-50 border-amber-200' };
  return { label: 'Alta', color: 'text-rose-800 bg-rose-50 border-rose-200' };
}

function GlucoseChart({ points, isPapa }) {
  if (!points || points.length === 0) return null;

  const ordered = [...points].reverse();
  const width = 320;
  const height = 145;
  const padX = 28;
  const padTop = 26;
  const padBottom = 28;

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
  const coords = ordered.map((p, idx) => ({
    x: getX(idx),
    y: getY(Number(p.glucosa)),
    val: Number(p.glucosa),
    label: formatDayLabel(p.dayKey)
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  const strokeColor = isPapa ? '#d97706' : '#2E5A44';

  return (
    <div
      className={`p-3 border ${
        isPapa
          ? 'rounded-2xl bg-gradient-to-b from-amber-50/60 to-white border-zinc-200'
          : 'rounded-2xl bg-[#F7F3EA] border-[#E2D9C5]'
      }`}
    >
      <div className="flex items-center justify-between mb-1 px-1">
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${
            isPapa ? 'text-amber-800' : 'text-[#2E5A44]'
          }`}
        >
          Evolución (mg/dL)
        </span>
        <span className="text-[11px] font-semibold text-zinc-400">
          Línea guía: 140 mg/dL
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
        <defs>
          <linearGradient id="glucoseFillWarm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {ref140Y >= padTop && ref140Y <= height - padBottom && (
          <line
            x1={padX - 8}
            y1={ref140Y}
            x2={width - padX + 8}
            y2={ref140Y}
            stroke="#cbd5e1"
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

        {coords.map((c, idx) => (
          <g key={idx}>
            <circle
              cx={c.x}
              cy={c.y}
              r="5.5"
              fill="#ffffff"
              stroke={strokeColor}
              strokeWidth="3"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-zinc-800 font-extrabold text-[11px]"
            >
              {c.val}
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-zinc-500 font-semibold text-[10px] capitalize"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function SummaryView({ records = [], config, activeUser = 'Mamá' }) {
  const [range, setRange] = useState('7');
  const isPapa = activeUser === 'Papá';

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
      { key: 'Mañana', label: 'Mañana', icon: Sunrise, accent: 'text-amber-700 bg-amber-50 border-amber-200/80' },
      { key: 'Tarde', label: 'Tarde', icon: Sun, accent: 'text-orange-700 bg-orange-50 border-orange-200/80' },
      { key: 'Noche', label: 'Noche', icon: Moon, accent: 'text-zinc-700 bg-zinc-100 border-zinc-300/80' }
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
        barColor: isPapa ? 'bg-[#232931]' : 'bg-[#2E5A44]'
      },
      {
        id: 'Cansada',
        label: isPapa ? 'Cansado / flojo' : 'Cansada / floja',
        emoji: '😔',
        barColor: 'bg-amber-400'
      },
      {
        id: 'Dolor',
        label: 'Con dolor / cabeza',
        emoji: '🤕',
        barColor: 'bg-[#D97736]'
      },
      {
        id: 'Mareada',
        label: isPapa ? 'Mareado' : 'Mareada',
        emoji: '😵‍💫',
        barColor: 'bg-rose-500'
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
      status: classifyGlucose(Number(latest.glucosa), latest.condicionGlucosa)
    };
  }, [normalizedRecords]);

  const handleExportPDF = () => {
    if (!allNormalized.length) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor permite las ventanas emergentes para generar el PDF.');
      return;
    }

    const accentColor = isPapa ? '#1F242B' : '#234234';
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
          .card .label { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; }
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

  const cardBase = isPapa
    ? 'rounded-3xl bg-white border border-zinc-200/90 shadow-xs'
    : 'rounded-[28px] bg-[#FDFBF7] border border-[#DED6C3] shadow-xs';

  if (!allNormalized.length) {
    return (
      <div className={`${cardBase} p-6 text-center mt-2`}>
        <p className="text-lg font-extrabold text-zinc-700">
          Aún no hay registros para {activeUser}
        </p>
        <p className="text-zinc-500 mt-1 text-base">
          Cuando anote su primera toma en &ldquo;Registrar&rdquo;, aquí aparecerá su resumen.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28">
      {/* BARRA DE PERIODO (7 / 30 / TODAS) + SACAR PDF */}
      <div className={`${cardBase} p-3.5 space-y-3`}>
        <div
          className={`grid grid-cols-3 gap-1.5 p-1 rounded-2xl ${
            isPapa ? 'bg-zinc-100' : 'bg-[#EFE9DC]'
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
                onClick={() => setRange(opt.id)}
                className={`py-2 rounded-xl text-sm font-extrabold transition-all ${
                  active
                    ? isPapa
                      ? 'bg-[#232931] text-white shadow-xs'
                      : 'bg-[#234234] text-[#FDFBF7] shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-1">
          <div>
            <p className="text-xs font-bold text-zinc-400">{rangeLabel}</p>
            <p className="text-sm font-extrabold text-zinc-800">
              {normalizedRecords.length}{' '}
              {normalizedRecords.length === 1 ? 'toma en este periodo' : 'tomas en este periodo'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportPDF}
            className={`px-4 py-2.5 rounded-2xl font-extrabold text-sm text-white flex items-center gap-2 shadow-sm active:scale-95 transition ${
              isPapa
                ? 'bg-[#D97706] hover:bg-[#B45309]'
                : 'bg-[#D97736] hover:bg-[#C26527]'
            }`}
          >
            <FileText className="w-4 h-4" />
            Sacar PDF
          </button>
        </div>
      </div>

      {!normalizedRecords.length ? (
        <div className={`${cardBase} p-6 text-center`}>
          <p className="text-base font-bold text-zinc-700">
            No hay tomas registradas en los {rangeLabel.toLowerCase()}.
          </p>
          <button
            type="button"
            onClick={() => setRange('all')}
            className="mt-3 text-sm font-extrabold underline text-zinc-800"
          >
            Ver todas las tomas históricas ({allNormalized.length})
          </button>
        </div>
      ) : (
        <>
          {/* BLOQUE 1: TENSIÓN ARTERIAL */}
          <section className={`${cardBase} p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2
                className={`text-lg flex items-center gap-2 ${
                  isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl ${
                    isPapa ? 'bg-amber-50 text-amber-700' : 'bg-[#E8F1EC] text-[#2E5A44]'
                  }`}
                >
                  <HeartPulse className="w-5 h-5" />
                </div>
                Tensión de {activeUser}
              </h2>
              {!isPapa && <LeafCornerBadge />}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div
                className={`rounded-2xl p-3.5 border ${
                  isPapa
                    ? 'bg-gradient-to-br from-zinc-100/90 to-amber-50/40 border-zinc-200'
                    : 'bg-[#F4EAD8]/70 border-[#E4CFAF]'
                }`}
              >
                <p className="text-xs font-bold uppercase text-zinc-500">
                  Promedio ({range === 'all' ? 'total' : `${range}d`})
                </p>
                <p
                  className={`text-2xl font-black mt-1 ${
                    isPapa ? 'text-zinc-900' : 'text-[#234234]'
                  }`}
                >
                  {bpStats.avgSys}/{bpStats.avgDia}
                </p>
                <p className="text-xs font-semibold text-zinc-500 mt-0.5">
                  mmHg · {bpStats.total} tomas
                </p>
              </div>

              <div
                className={`rounded-2xl p-3.5 border ${
                  isPapa
                    ? 'bg-emerald-50/70 border-emerald-200/70'
                    : 'bg-[#EBF3EE]/80 border-[#C6DEC9]'
                }`}
              >
                <p className="text-xs font-bold uppercase text-zinc-500">En meta</p>
                <p
                  className={`text-2xl font-black mt-1 ${
                    isPapa ? 'text-emerald-700' : 'text-[#2E5A44]'
                  }`}
                >
                  {bpStats.controlledPct}%
                </p>
                <p className="text-xs font-semibold text-zinc-500 mt-0.5">
                  ≤ {config?.targetSys || 139}/{config?.targetDia || 89}
                </p>
              </div>
            </div>

            {/* Promedio según momento del día */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-2">
                Promedio según momento del día
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {shiftStats.map((sh) => {
                  const Icon = sh.icon;
                  return (
                    <div
                      key={sh.key}
                      className={`rounded-2xl p-3 border text-center flex flex-col items-center justify-between ${
                        isPapa
                          ? 'border-zinc-200/80 bg-zinc-50/70'
                          : 'border-[#E6DEC8] bg-[#F7F3EA]/70'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-extrabold px-2 py-0.5 rounded-lg border ${sh.accent}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {sh.label}
                      </span>

                      {sh.count > 0 ? (
                        <>
                          <p className="text-base font-black text-zinc-800 mt-2">
                            {sh.avgSys}/{sh.avgDia}
                          </p>
                          <p className="text-[11px] font-semibold text-zinc-400">
                            {sh.count} {sh.count === 1 ? 'toma' : 'tomas'}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs font-semibold text-zinc-400 my-2.5">Sin tomas</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Promedio por día */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" />
                Promedio por día ({dailyGroups.length} {dailyGroups.length === 1 ? 'día' : 'días'})
              </h3>
              <div
                className={`divide-y rounded-2xl border overflow-hidden ${
                  isPapa
                    ? 'divide-zinc-100 border-zinc-200'
                    : 'divide-[#EFE9DC] border-[#E2D9C5]'
                }`}
              >
                {dailyGroups.slice(0, range === '7' ? 7 : 15).map((day) => {
                  const isHigh =
                    day.avgSys > (config?.targetSys || 139) ||
                    day.avgDia > (config?.targetDia || 89);
                  return (
                    <div
                      key={day.dayKey}
                      className="flex items-center justify-between px-3.5 py-2.5 bg-white"
                    >
                      <div>
                        <span className="font-bold text-zinc-800 capitalize">{day.label}</span>
                        {day.count > 1 && (
                          <span
                            className={`ml-2 text-xs font-bold px-2 py-0.5 rounded-full ${
                              isPapa
                                ? 'bg-amber-100/80 text-amber-900'
                                : 'bg-[#F4EAD8] text-[#8C4A1C]'
                            }`}
                          >
                            {day.count} tomas
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-black text-base ${
                            isHigh
                              ? 'text-amber-600'
                              : isPapa
                              ? 'text-zinc-900'
                              : 'text-[#234234]'
                          }`}
                        >
                          {day.avgSys}/{day.avgDia}
                        </span>
                        {isHigh ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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
            <section className={`${cardBase} p-5 space-y-4`}>
              <div className="flex items-center justify-between">
                <h2
                  className={`text-lg flex items-center gap-2 ${
                    isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
                  }`}
                >
                  <div className="p-1.5 rounded-xl bg-amber-50 text-amber-600">
                    <Smile className="w-5 h-5" />
                  </div>
                  ¿Cómo se ha sentido?
                </h2>
                <span className="text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-xl">
                  {moodStats.wellPct}% bien
                </span>
              </div>

              <div className="space-y-3">
                {moodStats.breakdown.map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-zinc-700 flex items-center gap-2">
                        <span className="text-base">{m.emoji}</span>
                        <span>{m.label}</span>
                      </span>
                      <span className="font-extrabold text-zinc-600 text-xs">
                        {m.count} ({m.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${m.barColor}`}
                        style={{ width: `${m.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BLOQUE 3: AZÚCAR */}
          <section className={`${cardBase} p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2
                className={`text-lg flex items-center gap-2 ${
                  isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl ${
                    isPapa ? 'bg-amber-50 text-amber-700' : 'bg-[#E8F1EC] text-[#2E5A44]'
                  }`}
                >
                  <Droplets className="w-5 h-5" />
                </div>
                Azúcar (Glucosa)
              </h2>
              {glucoseStats && (
                <span className="text-xs font-bold bg-zinc-100 text-zinc-700 px-2.5 py-1 rounded-xl">
                  {glucoseStats.total} {glucoseStats.total === 1 ? 'toma' : 'tomas'}
                </span>
              )}
            </div>

            {!glucoseStats ? (
              <p className="text-sm text-zinc-500 bg-zinc-50 p-4 rounded-2xl border border-zinc-200/80">
                No hay mediciones de glucosa en este periodo para {activeUser}.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`rounded-2xl p-3.5 border ${
                      isPapa
                        ? 'bg-gradient-to-br from-zinc-100/90 to-amber-50/40 border-zinc-200'
                        : 'bg-[#F4EAD8]/60 border-[#E4CFAF]'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase text-zinc-500">Última toma</p>
                    <p
                      className={`text-2xl font-black mt-1 ${
                        isPapa ? 'text-zinc-950' : 'text-[#234234]'
                      }`}
                    >
                      {glucoseStats.latest.glucosa}{' '}
                      <span className="text-xs font-bold text-zinc-500">mg/dL</span>
                    </p>
                    <span
                      className={`inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-md border ${glucoseStats.status.color}`}
                    >
                      {glucoseStats.status.label}
                    </span>
                  </div>

                  <div
                    className={`rounded-2xl p-3.5 border ${
                      isPapa
                        ? 'bg-zinc-50/80 border-zinc-200/80'
                        : 'bg-white border-[#E2D9C5]'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase text-zinc-500">Promedio azúcar</p>
                    <p className="text-2xl font-black text-zinc-800 mt-1">
                      {glucoseStats.avg}{' '}
                      <span className="text-xs font-bold text-zinc-500">mg/dL</span>
                    </p>
                    <p className="text-xs font-semibold text-zinc-500 mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {glucoseStats.daysSince === 0
                        ? 'Medida hoy'
                        : glucoseStats.daysSince === 1
                        ? 'Hace 1 día'
                        : `Hace ${glucoseStats.daysSince} días`}
                    </p>
                  </div>
                </div>

                <GlucoseChart points={glucoseStats.recent} isPapa={isPapa} />

                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-2">
                    Mediciones de azúcar en este periodo
                  </h3>
                  <div
                    className={`divide-y rounded-2xl border overflow-hidden ${
                      isPapa
                        ? 'divide-zinc-100 border-zinc-200'
                        : 'divide-[#EFE9DC] border-[#E2D9C5]'
                    }`}
                  >
                    {glucoseStats.recent.map((item) => {
                      const st = classifyGlucose(Number(item.glucosa), item.condicionGlucosa);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between px-3.5 py-2.5 bg-white"
                        >
                          <div>
                            <p className="font-bold text-zinc-800 text-sm capitalize">
                              {formatDayLabel(item.dayKey)}
                              {item.hora ? ` · ${item.hora}` : ''}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {item.condicionGlucosa || 'Sin especificar momento'}
                            </p>
                          </div>
                          <span
                            className={`font-extrabold text-sm px-2.5 py-1 rounded-xl border ${st.color}`}
                          >
                            {item.glucosa} mg/dL
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </section>

          {/* BLOQUE 4: HISTORIAL */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-500 px-1">
              Historial de tomas ({normalizedRecords.length})
            </h2>
            {normalizedRecords.slice(0, range === 'all' ? 50 : 25).map((r) => (
              <div
                key={r.id}
                className={`${cardBase} p-4 flex items-center justify-between gap-3`}
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-zinc-800 text-sm capitalize">
                    {formatDayLabel(r.dayKey)} · {r.hora} ({r.jornada})
                  </p>
                  <p className="text-xs text-zinc-500">
                    Ánimo: {formatMoodDisplay(r.animo, isPapa)}
                    {r.pulso ? ` · Pulso: ${r.pulso}` : ''}
                    {r.glucosa ? ` · Azúcar: ${r.glucosa} mg/dL` : ''}
                  </p>
                  {r.motivoAlerta && (
                    <p className="text-xs font-bold text-rose-700 pt-0.5">
                      Motivo: {r.motivoAlerta}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-lg font-black ${
                      isPapa ? 'text-zinc-900' : 'text-[#234234]'
                    }`}
                  >
                    {r.sistolica}/{r.diastolica}
                  </p>
                  <span className="text-[11px] font-bold text-zinc-500">
                    {r.estadoAlerta || 'Controlada'}
                  </span>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}