import { useState, useEffect, useMemo } from 'react';
import { Heart, Droplet, CheckCircle2, HelpCircle } from 'lucide-react';
import { getLocalDateTimeInfo, evaluateBP } from '../utils/healthUtils';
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

const ALERT_REASONS = [
  { id: 'Olvidé medicamento', label: '💊 Olvidé medicamento' },
  { id: 'Comida salada / dulce', label: '🍽️ Comida salada o dulce' },
  { id: 'Mal sueño / estrés', label: '😴 Dormí mal o estrés' },
  { id: 'Esfuerzo / prisa', label: '🚶 Caminé rápido / sin reposo' },
  { id: 'Sin motivo aparente', label: '🤷 Sin motivo aparente' }
];

function getCalendarDaysDiff(record) {
  let targetDate = null;
  const ts = Number(record.id);
  if (!isNaN(ts) && ts > 1000000000000) {
    const d = new Date(ts);
    targetDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  } else if (record.fecha) {
    const str = String(record.fecha).trim();
    const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) {
      targetDate = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    } else {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        targetDate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
      }
    }
  }

  if (!targetDate) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - targetDate) / (1000 * 60 * 60 * 24));
}

export default function RegisterForm({ config, records, activeUser = 'Mamá', onSave }) {
  const [nowInfo, setNowInfo] = useState(() => getLocalDateTimeInfo());
  const [animo, setAnimo] = useState('Bien');
  const [sistolica, setSistolica] = useState('');
  const [diastolica, setDiastolica] = useState('');
  const [pulso, setPulso] = useState('');
  const [midioGlucosa, setMidioGlucosa] = useState(false);
  const [glucosa, setGlucosa] = useState('');
  const [condicionGlucosa, setCondicionGlucosa] = useState('');
  const [motivoAlerta, setMotivoAlerta] = useState('');
  const [saving, setSaving] = useState(false);

  const isPapa = activeUser === 'Papá';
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
    const diffDays = getCalendarDaysDiff(last);

    if (diffDays === null) return { text: `Última toma: ${last.fecha}`, due: false };
    if (diffDays <= 0) return { text: 'Ya mediste azúcar hoy', due: false };
    if (diffDays === 1) return { text: 'Última toma de azúcar: ayer', due: false };
    if (diffDays >= 3) {
      return { text: `Hoy toca medir azúcar (pasaron ${diffDays} días)`, due: true };
    }
    return { text: `Última toma hace ${diffDays} días`, due: false };
  }, [records]);

  const bpEval =
    sistolica && diastolica ? evaluateBP(sistolica, diastolica, config) : null;

  const isGlucoseHigh = useMemo(() => {
    if (!midioGlucosa || !glucosa) return false;
    const val = Number(glucosa);
    const isFasting = condicionGlucosa.toLowerCase().includes('ayuna');
    return isFasting ? val >= 100 : val >= 140;
  }, [midioGlucosa, glucosa, condicionGlucosa]);

  const showSurvey = Boolean(
    (bpEval && bpEval.color !== 'emerald') || isGlucoseHigh
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sistolica || !diastolica) return;
    if (midioGlucosa && (!glucosa || !condicionGlucosa)) {
      alert('Por favor selecciona si la glucosa fue En ayunas o Después de comer.');
      return;
    }

    setSaving(true);
    const freshTime = getLocalDateTimeInfo();
    const evaluation = evaluateBP(sistolica, diastolica, config);

    const payload = {
      id: Date.now(),
      fecha: freshTime.fecha,
      hora: freshTime.hora,
      jornada: freshTime.jornada,
      animo,
      sistolica: Number(sistolica),
      diastolica: Number(diastolica),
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
    setSaving(false);
  };

  const cardBase = isPapa
    ? 'rounded-3xl bg-white border border-zinc-200/90 shadow-xs'
    : 'rounded-[28px] bg-[#FDFBF7] border border-[#DED6C3] shadow-xs';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-28">
      {/* RELOJ / FECHA */}
      <div className={`${cardBase} p-4 flex items-center justify-between`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 capitalize">
            {nowInfo.fechaLarga}
          </p>
          <p
            className={`text-2xl font-black mt-0.5 ${
              isPapa ? 'text-zinc-900' : 'font-serif text-[#234234]'
            }`}
          >
            {nowInfo.hora}
          </p>
        </div>
        <span
          className={`px-3.5 py-2 text-sm font-extrabold border ${
            isPapa
              ? 'rounded-2xl bg-amber-50 text-amber-900 border-amber-200/90'
              : 'rounded-2xl bg-[#EFE6D5] text-[#7A4419] border-[#DECAA8]'
          }`}
        >
          Jornada: {nowInfo.jornada}
        </span>
      </div>

      {/* SECCIÓN 1: ÁNIMO */}
      <section className={`${cardBase} p-5`}>
        <div className="flex items-center justify-between mb-3">
          <label
            className={`block text-lg ${
              isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
            }`}
          >
            1. ¿Cómo te sientes hoy?
          </label>
          {!isPapa && <LeafCornerBadge />}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {moods.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setAnimo(m.id)}
              className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all ${
                animo === m.id
                  ? isPapa
                    ? 'border-[#232931] bg-zinc-100/90 text-zinc-950 font-extrabold shadow-xs'
                    : 'border-[#2E5A44] bg-[#E8F1EC] text-[#1A3528] font-extrabold shadow-xs'
                  : isPapa
                  ? 'border-zinc-200 bg-zinc-50/60 text-zinc-700 hover:bg-white'
                  : 'border-[#E5DEC9] bg-[#F6F1E6] text-stone-700 hover:bg-white'
              }`}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-base leading-tight">{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* SECCIÓN 2: TENSIÓN ARTERIAL */}
      <section className={`${cardBase} p-5 space-y-4`}>
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-2xl ${
              isPapa ? 'bg-amber-50 text-amber-700' : 'bg-[#F5E3D8] text-[#B85426]'
            }`}
          >
            <Heart className="w-5 h-5" />
          </div>
          <h2
            className={`text-lg ${
              isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
            }`}
          >
            2. Tensión Arterial
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Alta (Sistólica)
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="125"
              required
              min="60"
              max="260"
              value={sistolica}
              onChange={(e) => setSistolica(e.target.value)}
              className={`w-full text-center text-3xl font-black py-3.5 rounded-2xl border-2 focus:bg-white focus:outline-none transition ${
                isPapa
                  ? 'bg-zinc-50/90 text-zinc-900 border-zinc-200 focus:border-[#232931]'
                  : 'bg-[#F6F1E6] text-[#234234] border-[#DCD2BC] focus:border-[#2E5A44]'
              }`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Baja (Diastólica)
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="80"
              required
              min="40"
              max="160"
              value={diastolica}
              onChange={(e) => setDiastolica(e.target.value)}
              className={`w-full text-center text-3xl font-black py-3.5 rounded-2xl border-2 focus:bg-white focus:outline-none transition ${
                isPapa
                  ? 'bg-zinc-50/90 text-zinc-900 border-zinc-200 focus:border-[#232931]'
                  : 'bg-[#F6F1E6] text-[#234234] border-[#DCD2BC] focus:border-[#2E5A44]'
              }`}
            />
          </div>
        </div>

        {bpEval && (
          <div
            className={`p-3 rounded-2xl text-center font-extrabold text-base border ${
              bpEval.color === 'emerald'
                ? 'bg-emerald-100 text-emerald-950 border-emerald-200'
                : bpEval.color === 'amber'
                ? 'bg-amber-100 text-amber-950 border-amber-200'
                : 'bg-rose-100 text-rose-950 border-rose-200'
            }`}
          >
            Estado: {bpEval.label}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-zinc-600 mb-1">
            Pulso / latidos (opcional)
          </label>
          <input
            type="number"
            inputMode="numeric"
            placeholder="Ej: 72"
            value={pulso}
            onChange={(e) => setPulso(e.target.value)}
            className={`w-full text-lg font-semibold px-4 py-2.5 rounded-2xl border focus:bg-white focus:outline-none ${
              isPapa
                ? 'bg-zinc-50/90 border-zinc-200 focus:border-[#232931]'
                : 'bg-[#F6F1E6] border-[#DCD2BC] focus:border-[#2E5A44]'
            }`}
          />
        </div>
      </section>

      {/* SECCIÓN 3: GLUCOSA */}
      <section className={`${cardBase} p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-2xl shrink-0 ${
                  isPapa ? 'bg-zinc-100 text-zinc-800' : 'bg-[#E8F1EC] text-[#2E5A44]'
                }`}
              >
                <Droplet className="w-5 h-5" />
              </div>
              <h2
                className={`text-lg ${
                  isPapa ? 'font-extrabold text-zinc-900' : 'font-serif font-bold text-[#234234]'
                }`}
              >
                3. ¿Mediste azúcar hoy?
              </h2>
            </div>
            <p
              className={`text-xs font-bold mt-1.5 ml-11 ${
                glucoseReminder.due
                  ? isPapa
                    ? 'text-amber-700'
                    : 'text-[#B85426]'
                  : 'text-zinc-500'
              }`}
            >
              {glucoseReminder.text}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMidioGlucosa(false)}
              className={`px-4 py-2 rounded-2xl font-bold transition ${
                !midioGlucosa
                  ? isPapa
                    ? 'bg-[#232931] text-white'
                    : 'bg-[#234234] text-white'
                  : 'bg-zinc-100 text-zinc-600'
              }`}
            >
              No
            </button>
            <button
              type="button"
              onClick={() => setMidioGlucosa(true)}
              className={`px-4 py-2 rounded-2xl font-bold transition ${
                midioGlucosa
                  ? isPapa
                    ? 'bg-[#D97706] text-white'
                    : 'bg-[#D97736] text-white'
                  : 'bg-zinc-100 text-zinc-600'
              }`}
            >
              Sí
            </button>
          </div>
        </div>

        {midioGlucosa && (
          <div className="space-y-3 pt-3 border-t border-zinc-200/70">
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-1">
                Valor de glucosa (mg/dL)
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Ej: 98"
                required={midioGlucosa}
                value={glucosa}
                onChange={(e) => setGlucosa(e.target.value)}
                className={`w-full text-center text-3xl font-black py-3 rounded-2xl border-2 focus:bg-white focus:outline-none ${
                  isPapa
                    ? 'bg-amber-50/40 text-zinc-900 border-amber-300/80 focus:border-[#D97706]'
                    : 'bg-[#F6F1E6] text-[#234234] border-[#D97736]/50 focus:border-[#D97736]'
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2">
                ¿Cómo te la tomaste? (Obligatorio)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['En ayunas', 'Después de comer'].map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setCondicionGlucosa(cond)}
                    className={`py-3 px-3 rounded-2xl border-2 font-bold text-base transition ${
                      condicionGlucosa === cond
                        ? isPapa
                          ? 'border-[#D97706] bg-amber-50 text-amber-950'
                          : 'border-[#D97736] bg-[#FDF1E8] text-[#7A350C]'
                        : 'border-zinc-200 text-zinc-700'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* MINI-ENCUESTA AUTOMÁTICA SI SALIÓ ALTA */}
      {showSurvey && (
        <section className="rounded-3xl bg-rose-50/95 border-2 border-rose-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-extrabold text-rose-950">
                Salió un poco alta hoy · ¿A qué crees que se deba?
              </h3>
              <p className="text-xs font-medium text-rose-800/85 mt-0.5">
                Toca una opción (opcional) para que el médico sepa qué pasó:
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALERT_REASONS.map((item) => {
              const picked = motivoAlerta === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMotivoAlerta(picked ? '' : item.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition ${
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

      {/* BOTÓN GUARDAR */}
      <button
        type="submit"
        disabled={saving}
        style={{
          backgroundColor: isPapa ? '#d97706' : '#1b3b2b',
          color: '#ffffff'
        }}
        className={`w-full py-4 rounded-2xl text-xl font-black text-white shadow-lg border-2 flex items-center justify-center gap-2 active:scale-[0.99] transition ${
          isPapa
            ? 'bg-amber-600 hover:bg-amber-700 border-amber-800 shadow-amber-900/20'
            : 'bg-emerald-900 hover:bg-emerald-950 border-emerald-950 shadow-stone-900/20'
        }`}
      >
        <CheckCircle2 className="w-6 h-6 text-white" />
        <span>{saving ? 'Guardando...' : 'Guardar Registro'}</span>
      </button>
    </form>
  );
}