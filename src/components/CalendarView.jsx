import { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import {
  normalizeLocalDay,
  formatDayLabel,
  isRecordAttentionNeeded
} from '../utils/healthUtils';
import { getUserTheme } from '../utils/themeConfig';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function CalendarView({ records = [], config, activeUser = 'Mamá' }) {
  const theme = useMemo(() => getUserTheme(activeUser), [activeUser]);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const [selectedDay, setSelectedDay] = useState(todayYmd);

  const byDay = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const ymd = normalizeLocalDay(r.fecha);
      if (!ymd) return;
      if (!map.has(ymd)) {
        map.set(ymd, { items: [], hasBad: false });
      }
      const entry = map.get(ymd);
      entry.items.push(r);
      if (isRecordAttentionNeeded(r, config)) {
        entry.hasBad = true;
      }
    });
    return map;
  }, [records, config]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      cells.push({
        dayNum: d,
        ymd,
        data: byDay.get(ymd) || null
      });
    }
    return cells;
  }, [viewYear, viewMonth, byDay]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('es-CO', {
    month: 'long',
    year: 'numeric'
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedData = selectedDay ? byDay.get(selectedDay) : null;

  return (
    <div className="space-y-4 pb-32">
      <section className={`${theme.cardSurface} p-5`}>
        {/* Cabecera del mes con botones táctiles >= 44x44px */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <h2 className={`text-lg capitalize flex items-center gap-2 ${theme.sectionTitle}`}>
            <CalendarIcon className="w-5 h-5 opacity-75" aria-hidden="true" />
            {monthTitle}
          </h2>

          <button
            type="button"
            onClick={handleNextMonth}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Leyenda */}
        <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-600 mb-3">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
            Día alto / alerta
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
            Día controlado
          </span>
        </div>

        {/* Días de la semana */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-xs font-extrabold uppercase text-slate-500 py-1">
              {w}
            </div>
          ))}
        </div>

        {/* Cuadrícula de días (>= 44px de alto) */}
        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} className="h-11" />;

            const isSelected = selectedDay === cell.ymd;
            const hasRecords = Boolean(cell.data);
            const isBad = cell.data?.hasBad;

            let cellStyle = 'bg-slate-50/70 text-slate-600 border-transparent';
            if (hasRecords && isBad) {
              cellStyle = 'bg-rose-600 text-white font-black border-rose-700 shadow-xs';
            } else if (hasRecords && !isBad) {
              cellStyle = 'bg-emerald-100 text-emerald-950 font-extrabold border-emerald-300';
            }

            return (
              <button
                key={cell.ymd}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${cell.dayNum}${
                  hasRecords ? (isBad ? ', con valor alto' : ', controlado') : ''
                }`}
                onClick={() => setSelectedDay(cell.ymd)}
                className={`min-h-[44px] rounded-xl border text-sm flex flex-col items-center justify-center transition-all ${cellStyle} ${
                  isSelected ? 'ring-2 ring-offset-2 ring-slate-800 scale-105' : ''
                }`}
              >
                <span>{cell.dayNum}</span>
                {hasRecords && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isBad ? 'bg-white' : 'bg-emerald-700'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* DETALLE DEL DÍA SELECCIONADO */}
      <section className={`${theme.cardSurface} p-5 space-y-3`}>
        <h3 className={`text-base ${theme.sectionTitle}`}>
          Detalle del {formatDayLabel(selectedDay)} ({selectedDay})
        </h3>

        {!selectedData ? (
          <p className="text-sm text-slate-600">
            No hubo mediciones registradas este día para {activeUser}.
          </p>
        ) : (
          <div className="space-y-2.5">
            {selectedData.items.map((r) => {
              const bad = isRecordAttentionNeeded(r, config);
              return (
                <div
                  key={r.id}
                  className={`p-3.5 rounded-2xl border ${
                    bad
                      ? 'bg-rose-50/80 border-rose-200'
                      : 'bg-emerald-50/50 border-emerald-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {bad ? (
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2
                          className="w-5 h-5 text-emerald-700 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p className="font-extrabold text-slate-800 text-sm">
                          {r.hora} · {r.jornada}
                        </p>
                        <p className="text-xs text-slate-600">
                          Ánimo: {r.animo}
                          {r.glucosa
                            ? ` · Azúcar: ${r.glucosa} mg/dL${
                                r.condicionGlucosa ? ` (${r.condicionGlucosa})` : ''
                              }`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`text-lg font-black shrink-0 ${
                        bad ? 'text-rose-700' : 'text-emerald-800'
                      }`}
                    >
                      {r.sistolica}/{r.diastolica}
                    </p>
                  </div>

                  {r.motivoAlerta && (
                    <div className="mt-2 pt-2 border-t border-rose-200/70 text-xs font-bold text-rose-900">
                      Posible causa anotada: {r.motivoAlerta}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}