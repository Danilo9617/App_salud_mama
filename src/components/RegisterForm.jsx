import { useState, useEffect, useMemo, useRef } from 'react';
import { Heart, Droplet, CheckCircle2, HelpCircle, AlertCircle, Clock } from 'lucide-react';
import {
  getLocalDateTimeInfo,
  evaluateBP,
  evaluateGlucose,
  evaluateRecord,
  normalizeLocalDay,
  diffDaysFromToday
} from '../utils/healthUtils';
import { getUserTheme } from '../utils/themeConfig';
import { LeafCornerBadge } from './ThemeDecorations';

function getMoodOptions(activeUser) {
  const isPapa = activeUser === 'Papá';
  return [
    { id: 'Bien', label: 'Me siento bien', emoji: '😊' },
    { id: 'Cansada', label: isPapa ? 'Cansado / flojo' : 'Cansada / floja', emoji: '😔' },
    { id: 'Dolor', label: 'Con dolor / cabeza', emoji: '🤕' },
    { id: 'Mareada', label: isPapa ? 'Mareado' : 'Mareada', emoji: '😵‍💫' }
  ];
}

const HIGH_REASONS = [
  { id: 'Olvidé medicamento', label: '💊 Olvidé medicamento' },
  { id: 'Comida salada / dulce', label: '🍽️ Comida salada o dulce' },
  { id: 'Mal sueño / estrés', label: '😴 Dormí mal o estrés' },
  { id: 'Esfuerzo / prisa', label: '🚶 Caminé rápido / sin reposo' },
  { id: 'Sin motivo aparente', label: '🤷 Sin motivo aparente' }
];

const LOW_REASONS = [
  { id: 'Muchas horas sin comer', label: '🍽️ Muchas horas sin comer' },
  { id: 'Poca agua / calor', label: '💧 Poca agua o calor' },
  { id: 'Medicamento reciente', label: '💊 Medicamento reciente' },
  { id: 'Me levanté muy rápido', label: '🧍 Me levanté rápido' },
  { id: 'Sin motivo aparente', label: '🤷 Sin motivo aparente' }
];

const WHEN_OPTIONS = [
  { id: 'now', label: 'Ahora mismo' },
  { id: 'earlier', label: 'Hace un rato (hoy)' },
  { id: 'yesterday', label: 'Ayer' }
];

const BLOCKED_NUM_KEYS = new Set(['e', 'E', '+', '-', '.', ',']);

function blockInvalidNumberKey(e) {
  if (BLOCKED_NUM_KEYS.has(e.key)) {
    e.preventDefault();
  }
}

export default function RegisterForm({ config, records, activeUser = 'Mamá', onSave }) {
  const [nowInfo, setNowInfo] = useState(() => getLocalDateTimeInfo());
  const [whenMode, setWhenMode] = useState('now');
  const [customShift, setCustomShift] = useState('Mañana');
  const [animo, setAnimo] = useState('Bien');
  const [sistolica, setSistolica] = useState('');
  const [diastolica, setDiastolica] = useState('');
  const [pulso, setPulso] = useState('');
  const [midioGlucosa, setMidioGlucosa] = useState(false);
  const [glucosa, setGlucosa] = useState('');
  const [condicionGlucosa, setCondicionGlucosa] = useState('');
  const [formError, setFormError] = useState('');
  const [motivoAlerta, setMotivoAlerta] = useState('');
  const [saving, setSaving] = useState(false);
  const submitLock = useRef(false);

  const theme = useMemo(() => getUserTheme(activeUser), [activeUser]);
  const isPapa = theme.isPapa;
  const moods = useMemo(() => getMoodOptions(activeUser), [activeUser]);

  useEffect(() => {
    const timer = setInterval(() => setNowInfo(getLocalDateTimeInfo()), 15000);
    return () => clearInterval(timer);
  }, []);

  const glucoseReminder = useMemo(() => {
    const withGlucose = records
      .filter((r) => r.glucosa && Number(r.glucosa) > 0)
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

    if (!withGlucose.length) {
      return { text: 'Sin tomas de azúcar registradas aún', due: true };
    }

    const last = withGlucose[0];
    const diffDays = diffDaysFromToday(normalizeLocalDay(last.fecha));

    if (diffDays === null) return { text: `Última toma: ${last.fecha}`, due: false };
    if (diffDays <= 0) return { text: 'Ya mediste azúcar hoy', due: false };
    if (diffDays === 1) return { text: 'Última toma de azúcar: ayer', due: false };
    if (diffDays >= 3) {
      return { text: `Hoy toca medir azúcar (pasaron ${diffDays} días)`, due: true };
    }
    return { text: `Última toma hace ${diffDays} días`, due: false };
  }, [records]);

  const sysNum = Number(sistolica);
  const diaNum = Number(diastolica);
  const hasInvertedBP = Boolean(sistolica && diastolica && diaNum >= sysNum);

  const bpEval =
    sistolica && diastolica && !hasInvertedBP
      ? evaluateBP(sistolica, diastolica, config)
      : null;

  const gluEval = useMemo(() => {
    if (!midioGlucosa || !glucosa) return null;
    return evaluateGlucose(glucosa, condicionGlucosa);
  }, [midioGlucosa, glucosa, condicionGlucosa]);

  const isLowReading = Boolean(bpEval?.level === 'low' || gluEval?.level === 'low');
  const showSurvey = Boolean(
    (bpEval && bpEval.level !== 'normal') || (gluEval && gluEval.level !== 'normal')
  );
  const surveyReasons = isLowReading ? LOW_REASONS : HIGH_REASONS;

  const buildRecordDateTime = () => {
    const baseDate = new Date();
    if (whenMode === 'yesterday') {
      baseDate.setDate(baseDate.getDate() - 1);
    }
    const info = getLocalDateTimeInfo(baseDate);
    if (whenMode === 'now') {
      return info;
    }
    const approxHours = { Mañana: '8:00 a. m.', Tarde: '3:00 p. m.', Noche: '8:00 p. m.' };
    return {
      ...info,
      jornada: customShift,
      hora: approxHours[customShift] || info.hora
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLock.current || saving) return;

    if (!sistolica || !diastolica) {
      setFormError('Escribe los dos números de la tensión (Alta y Baja).');
      return;
    }

    if (hasInvertedBP) {
      setFormError(
        'Revisa los números: la Alta (Sistólica) debe ser mayor que la Baja (Diastólica).'
      );
      return;
    }

    if (midioGlucosa && (!glucosa || !condicionGlucosa)) {
      setFormError('Selecciona si la glucosa fue En ayunas o Después de comer.');
      return;
    }

    setFormError('');
    submitLock.current = true;
    setSaving(true);

    try {
      const freshTime = buildRecordDateTime();
      const evaluation = evaluateRecord(
        sistolica,
        diastolica,
        midioGlucosa ? glucosa : null,
        midioGlucosa ? condicionGlucosa : '',
        config
      );

      const payload = {
        id: Date.now(),
        fecha: normalizeLocalDay(freshTime.fecha) || freshTime.fecha,
        hora: freshTime.hora,
        jornada: freshTime.jornada,
        animo,
        sistolica: sysNum,
        diastolica: diaNum,
        pulso: pulso ? Number(pulso) : null,
        glucosa: midioGlucosa ? Number(glucosa) : null,
        condicionGlucosa: midioGlucosa ? condicionGlucosa : '',
        estadoAlerta: evaluation.label,
        dispararAlerta: evaluation.alert,
        motivoAlerta: showSurvey ? motivoAlerta : ''
      };

      await onSave(payload, evaluation);

      setSistolica('');
      setDiastolica('');
      setPulso('');
      setMidioGlucosa(false);
      setGlucosa('');
      setCondicionGlucosa('');
      setMotivoAlerta('');
      setWhenMode('now');
    } finally {
      setSaving(false);
      setTimeout(() => {
        submitLock.current = false;
      }, 600);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-32" noValidate>
      {/* RELOJ / FECHA + OPCIÓN DE ANOTAR TOMA ATRASADA */}
      <div className={`${theme.cardSurface} p-4 space-y-3`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 capitalize">
              {nowInfo.fechaLarga}
            </p>
            <p className={`text-2xl font-black mt-0.5 ${theme.sectionTitle}`}>{nowInfo.hora}</p>
          </div>
          <span
            className={`px-3.5 py-2 text-sm font-extrabold border ${
              isPapa
                ? 'rounded-2xl bg-amber-50 text-amber-900 border-amber-200/90'
                : 'rounded-2xl bg-[#EFE6D5] text-[#7A4419] border-[#DECAA8]'
            }`}
          >
            Jornada: {whenMode === 'now' ? nowInfo.jornada : customShift}
          </span>
        </div>

        {/* Selector rápido de momento de la toma */}
        <div className="pt-2 border-t border-zinc-200/70">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 mb-2">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>¿Cuándo te la tomaste?</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {WHEN_OPTIONS.map((opt) => {
              const active = whenMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setWhenMode(opt.id)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                    active
                      ? isPapa
                        ? 'bg-[#232931] text-white border-[#232931]'
                        : 'bg-[#234234] text-white border-[#234234]'
                      : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {whenMode !== 'now' && (
            <div className="grid grid-cols-3 gap-1.5 mt-2">
              {['Mañana', 'Tarde', 'Noche'].map((sh) => {
                const active = customShift === sh;
                return (
                  <button
                    key={sh}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCustomShift(sh)}
                    className={`min-h-[40px] py-1.5 rounded-xl text-xs font-bold border transition ${
                      active
                        ? isPapa
                          ? 'bg-amber-100 text-amber-950 border-amber-400'
                          : 'bg-[#EFE6D5] text-[#7A4419] border-[#C9A875]'
                        : 'bg-white text-zinc-600 border-zinc-200'
                    }`}
                  >
                    {sh}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SECCIÓN 1: ÁNIMO */}
      <section className={`${theme.cardSurface} p-5`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className={`text-lg ${theme.sectionTitle}`}>1. ¿Cómo te sientes hoy?</h2>
          {!isPapa && <LeafCornerBadge />}
        </div>

        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Estado de ánimo">
          {moods.map((m) => {
            const selected = animo === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setAnimo(m.id)}
                className={`min-h-[54px] p-3.5 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all ${
                  selected
                    ? isPapa
                      ? 'border-[#232931] bg-zinc-100/90 text-zinc-950 font-extrabold shadow-xs'
                      : 'border-[#2E5A44] bg-[#E8F1EC] text-[#1A3528] font-extrabold shadow-xs'
                    : isPapa
                    ? 'border-zinc-200 bg-zinc-50/60 text-zinc-700 hover:bg-white'
                    : 'border-[#E5DEC9] bg-[#F6F1E6] text-stone-700 hover:bg-white'
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {m.emoji}
                </span>
                <span className="text-base leading-tight">{m.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECCIÓN 2: TENSIÓN ARTERIAL */}
      <section className={`${theme.cardSurface} p-5 space-y-4`}>
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-2xl ${
              isPapa ? 'bg-amber-50 text-amber-700' : 'bg-[#F5E3D8] text-[#B85426]'
            }`}
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className={`text-lg ${theme.sectionTitle}`}>2. Tensión Arterial</h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="input-sistolica"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5"
            >
              Alta (Sistólica)
            </label>
            <input
              id="input-sistolica"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="125"
              required
              min="60"
              max="260"
              value={sistolica}
              onKeyDown={blockInvalidNumberKey}
              onChange={(e) => {
                setSistolica(e.target.value);
                setFormError('');
              }}
              className={`w-full text-center text-3xl font-black py-3.5 rounded-2xl border-2 focus:bg-white focus:outline-none transition ${theme.inputSurface}`}
            />
          </div>
          <div>
            <label
              htmlFor="input-diastolica"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5"
            >
              Baja (Diastólica)
            </label>
            <input
              id="input-diastolica"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="80"
              required
              min="40"
              max="160"
              value={diastolica}
              onKeyDown={blockInvalidNumberKey}
              onChange={(e) => {
                setDiastolica(e.target.value);
                setFormError('');
              }}
              className={`w-full text-center text-3xl font-black py-3.5 rounded-2xl border-2 focus:bg-white focus:outline-none transition ${theme.inputSurface}`}
            />
          </div>
        </div>

        {hasInvertedBP && (
          <div
            role="alert"
            className="p-3 rounded-2xl text-sm font-bold text-rose-800 bg-rose-50 border border-rose-200 flex items-center gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" aria-hidden="true" />
            <span>
              Parece que quedaron al revés: el primer número ({sistolica}) debe ser mayor que el segundo ({diastolica}).
            </span>
          </div>
        )}

        {bpEval && (
          <div
            role="status"
            className={`p-3 rounded-2xl text-center font-extrabold text-base border ${
              bpEval.color === 'emerald'
                ? 'bg-emerald-100 text-emerald-950 border-emerald-200'
                : bpEval.color === 'amber'
                ? 'bg-amber-100 text-amber-950 border-amber-200'
                : 'bg-rose-100 text-rose-950 border-rose-200'
            }`}
          >
            Tensión: {bpEval.label}
          </div>
        )}

        <div>
          <label
            htmlFor="input-pulso"
            className="block text-sm font-semibold text-zinc-600 mb-1"
          >
            Pulso / latidos (opcional)
          </label>
          <input
            id="input-pulso"
            type="number"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Ej: 72"
            min="35"
            max="220"
            value={pulso}
            onKeyDown={blockInvalidNumberKey}
            onChange={(e) => setPulso(e.target.value)}
            className={`w-full text-lg font-semibold px-4 py-3 rounded-2xl border focus:bg-white focus:outline-none ${theme.inputSurface}`}
          />
        </div>
      </section>

      {/* SECCIÓN 3: GLUCOSA */}
      <section className={`${theme.cardSurface} p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-2xl shrink-0 ${
                  isPapa ? 'bg-zinc-100 text-zinc-800' : 'bg-[#E8F1EC] text-[#2E5A44]'
                }`}
              >
                <Droplet className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className={`text-lg ${theme.sectionTitle}`}>3. ¿Mediste azúcar hoy?</h2>
            </div>
            <p
              className={`text-xs font-bold mt-1.5 ml-11 ${
                glucoseReminder.due
                  ? isPapa
                    ? 'text-amber-800'
                    : 'text-[#B85426]'
                  : 'text-zinc-600'
              }`}
            >
              {glucoseReminder.text}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={!midioGlucosa}
              onClick={() => {
                setMidioGlucosa(false);
                setFormError('');
              }}
              className={`min-h-[44px] min-w-[52px] px-4 py-2 rounded-2xl font-bold transition ${
                !midioGlucosa
                  ? isPapa
                    ? 'bg-[#232931] text-white'
                    : 'bg-[#234234] text-white'
                  : 'bg-zinc-100 text-zinc-700'
              }`}
            >
              No
            </button>
            <button
              type="button"
              aria-pressed={midioGlucosa}
              onClick={() => setMidioGlucosa(true)}
              className={`min-h-[44px] min-w-[52px] px-4 py-2 rounded-2xl font-bold transition ${
                midioGlucosa
                  ? isPapa
                    ? 'bg-[#D97706] text-white'
                    : 'bg-[#D97736] text-white'
                  : 'bg-zinc-100 text-zinc-700'
              }`}
            >
              Sí
            </button>
          </div>
        </div>

        {midioGlucosa && (
          <div className="space-y-3 pt-3 border-t border-zinc-200/70">
            <div>
              <label
                htmlFor="input-glucosa"
                className="block text-sm font-bold text-zinc-700 mb-1"
              >
                Valor de glucosa (mg/dL)
              </label>
              <input
                id="input-glucosa"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Ej: 98"
                required={midioGlucosa}
                min="30"
                max="600"
                value={glucosa}
                onKeyDown={blockInvalidNumberKey}
                onChange={(e) => {
                  setGlucosa(e.target.value);
                  setFormError('');
                }}
                className={`w-full text-center text-3xl font-black py-3 rounded-2xl border-2 focus:bg-white focus:outline-none ${
                  isPapa
                    ? 'bg-amber-50/40 text-zinc-900 border-amber-300/80 focus:border-[#D97706]'
                    : 'bg-[#F6F1E6] text-[#234234] border-[#D97736]/50 focus:border-[#D97736]'
                }`}
              />
            </div>

            <div>
              <span className="block text-sm font-bold text-zinc-700 mb-2">
                ¿Cómo te la tomaste? (Obligatorio)
              </span>
              <div
                className="grid grid-cols-2 gap-3"
                role="radiogroup"
                aria-label="Momento de toma de glucosa"
              >
                {['En ayunas', 'Después de comer'].map((cond) => {
                  const selected = condicionGlucosa === cond;
                  return (
                    <button
                      key={cond}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setCondicionGlucosa(cond);
                        setFormError('');
                      }}
                      className={`min-h-[48px] py-3 px-3 rounded-2xl border-2 font-bold text-base transition ${
                        selected
                          ? isPapa
                            ? 'border-[#D97706] bg-amber-50 text-amber-950'
                            : 'border-[#D97736] bg-[#FDF1E8] text-[#7A350C]'
                          : 'border-zinc-200 text-zinc-700 bg-white/70'
                      }`}
                    >
                      {cond}
                    </button>
                  );
                })}
              </div>
            </div>

            {gluEval && condicionGlucosa && (
              <div
                role="status"
                className={`p-3 rounded-2xl text-center font-extrabold text-base border ${gluEval.badgeColor}`}
              >
                Glucosa: {gluEval.label}
              </div>
            )}
          </div>
        )}
      </section>

      {/* MINI-ENCUESTA AUTOMÁTICA SI SALIÓ ALTA O BAJA */}
      {showSurvey && (
        <section className="rounded-3xl bg-rose-50/95 border-2 border-rose-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-extrabold text-rose-950">
                {isLowReading
                  ? 'Salió un poco baja · ¿A qué crees que se deba?'
                  : 'Valor fuera de lo habitual · ¿A qué crees que se deba?'}
              </h3>
              <p className="text-xs font-medium text-rose-800/85 mt-0.5">
                Toca una opción (opcional) para que el médico sepa qué pasó:
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {surveyReasons.map((item) => {
              const picked = motivoAlerta === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => setMotivoAlerta(picked ? '' : item.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold border transition ${
                    picked
                      ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                      : 'bg-white text-rose-950 border-rose-200 hover:bg-rose-100/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {formError && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-100 border border-rose-300 text-rose-950 font-bold text-sm flex items-center gap-2"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* BOTÓN GUARDAR */}
      <button
        type="submit"
        disabled={saving}
        style={{
          backgroundColor: theme.primaryBtnHex,
          color: '#ffffff'
        }}
        className={`w-full min-h-[56px] py-4 rounded-2xl text-xl font-black text-white shadow-lg border-2 flex items-center justify-center gap-2 active:scale-[0.99] transition disabled:opacity-60 ${theme.primaryBtn}`}
      >
        <CheckCircle2 className="w-6 h-6 text-white" aria-hidden="true" />
        <span>{saving ? 'Guardando...' : 'Guardar Registro'}</span>
      </button>
    </form>
  );
}