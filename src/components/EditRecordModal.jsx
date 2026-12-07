import { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { evaluateRecord } from '../utils/healthUtils';

const MOOD_CHOICES = [
  { id: 'Bien', label: 'Bien' },
  { id: 'Cansada', label: 'Cansado / Cansada' },
  { id: 'Dolor', label: 'Dolor / cabeza' },
  { id: 'Mareada', label: 'Mareado / Mareada' }
];

export default function EditRecordModal({ record, config, onSave, onClose }) {
  const [usuario, setUsuario] = useState('Mamá');
  const [sistolica, setSistolica] = useState('');
  const [diastolica, setDiastolica] = useState('');
  const [pulso, setPulso] = useState('');
  const [glucosa, setGlucosa] = useState('');
  const [condicionGlucosa, setCondicionGlucosa] = useState('');
  const [animo, setAnimo] = useState('Bien');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!record) return;
    setUsuario(record.usuario || 'Mamá');
    setSistolica(record.sistolica != null ? String(record.sistolica) : '');
    setDiastolica(record.diastolica != null ? String(record.diastolica) : '');
    setPulso(record.pulso != null && record.pulso !== '' ? String(record.pulso) : '');
    setGlucosa(record.glucosa != null && record.glucosa !== '' ? String(record.glucosa) : '');
    setCondicionGlucosa(record.condicionGlucosa || '');
    setAnimo(record.animo || 'Bien');
    setErrorMsg('');
  }, [record]);

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const sys = Number(sistolica);
    const dia = Number(diastolica);

    if (!sys || !dia || sys <= 0 || dia <= 0) {
      setErrorMsg('Escribe la tensión alta y baja.');
      return;
    }
    if (dia >= sys) {
      setErrorMsg('La tensión alta debe ser mayor que la baja.');
      return;
    }

    const gluVal = glucosa !== '' ? Number(glucosa) : null;
    if (gluVal && !condicionGlucosa) {
      setErrorMsg('Indica si la glucosa fue En ayunas o Después de comer.');
      return;
    }

    const evaluation = evaluateRecord(
      sys,
      dia,
      gluVal,
      gluVal ? condicionGlucosa : '',
      config
    );

    const updated = {
      ...record,
      usuario,
      animo,
      sistolica: sys,
      diastolica: dia,
      pulso: pulso !== '' ? Number(pulso) : null,
      glucosa: gluVal,
      condicionGlucosa: gluVal ? condicionGlucosa : '',
      estadoAlerta: evaluation.label,
      dispararAlerta: evaluation.alert
    };

    onSave(updated);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-zinc-200 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 id="edit-modal-title" className="text-lg font-bold text-zinc-900">
              Editar toma
            </h3>
            <p className="text-xs text-zinc-600">
              {record.fecha} · {record.hora}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar edición"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-zinc-100 text-zinc-700"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cambiar a quién pertenece la toma */}
        <div>
          <span className="block text-xs font-bold text-zinc-700 mb-1.5">
            ¿A quién pertenece este registro?
          </span>
          <div className="grid grid-cols-2 gap-2">
            {['Mamá', 'Papá'].map((person) => (
              <button
                key={person}
                type="button"
                aria-pressed={usuario === person}
                onClick={() => setUsuario(person)}
                className={`min-h-[44px] rounded-xl font-bold text-sm border ${
                  usuario === person
                    ? 'bg-[#1f4d3a] text-white border-[#1f4d3a]'
                    : 'bg-zinc-50 text-zinc-800 border-zinc-200'
                }`}
              >
                {person}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="edit-sys" className="block text-xs font-bold text-zinc-700 mb-1">
              Alta (Sistólica)
            </label>
            <input
              id="edit-sys"
              type="number"
              inputMode="numeric"
              value={sistolica}
              onChange={(e) => setSistolica(e.target.value)}
              className="w-full text-center text-2xl font-bold py-2.5 rounded-xl border border-zinc-300 bg-zinc-50"
            />
          </div>
          <div>
            <label htmlFor="edit-dia" className="block text-xs font-bold text-zinc-700 mb-1">
              Baja (Diastólica)
            </label>
            <input
              id="edit-dia"
              type="number"
              inputMode="numeric"
              value={diastolica}
              onChange={(e) => setDiastolica(e.target.value)}
              className="w-full text-center text-2xl font-bold py-2.5 rounded-xl border border-zinc-300 bg-zinc-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="edit-pulso" className="block text-xs font-bold text-zinc-700 mb-1">
              Pulso (opcional)
            </label>
            <input
              id="edit-pulso"
              type="number"
              inputMode="numeric"
              value={pulso}
              onChange={(e) => setPulso(e.target.value)}
              className="w-full text-center text-lg font-semibold py-2 rounded-xl border border-zinc-300 bg-zinc-50"
            />
          </div>
          <div>
            <label htmlFor="edit-glu" className="block text-xs font-bold text-zinc-700 mb-1">
              Azúcar mg/dL
            </label>
            <input
              id="edit-glu"
              type="number"
              inputMode="numeric"
              value={glucosa}
              onChange={(e) => setGlucosa(e.target.value)}
              className="w-full text-center text-lg font-semibold py-2 rounded-xl border border-zinc-300 bg-zinc-50"
            />
          </div>
        </div>

        {glucosa !== '' && (
          <div className="grid grid-cols-2 gap-2">
            {['En ayunas', 'Después de comer'].map((cond) => (
              <button
                key={cond}
                type="button"
                aria-pressed={condicionGlucosa === cond}
                onClick={() => setCondicionGlucosa(cond)}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border ${
                  condicionGlucosa === cond
                    ? 'bg-amber-600 text-white border-amber-700'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`}
              >
                {cond}
              </button>
            ))}
          </div>
        )}

        <div>
          <span className="block text-xs font-bold text-zinc-700 mb-1.5">Cómo se sentía</span>
          <div className="grid grid-cols-2 gap-2">
            {MOOD_CHOICES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={animo === m.id}
                onClick={() => setAnimo(m.id)}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border ${
                  animo === m.id
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl bg-zinc-100 text-zinc-800 font-bold text-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[46px] rounded-xl bg-[#1f4d3a] text-white font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}