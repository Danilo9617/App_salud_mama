import { AlertTriangle, MessageCircle, X } from 'lucide-react';

function getClinicalGuidance(evaluation) {
  const bpLevel = evaluation.bp?.level;
  const gluLevel = evaluation.glu?.level;

  if (gluLevel === 'low') {
    return 'Toma de inmediato medio vaso de jugo natural o agua con 1 cucharada de azúcar, espera 15 minutos y vuelve a medir la glucosa. Avísale a Daniel por WhatsApp.';
  }
  if (gluLevel === 'high' && !evaluation.bp?.alert) {
    return 'Toma un vaso de agua pura, mantente en reposo y avísale a Daniel por WhatsApp para revisar juntos este valor de azúcar.';
  }
  if (bpLevel === 'low' && !evaluation.glu?.alert) {
    return 'Acuéstate o siéntate con las piernas un poco elevadas, toma agua despacio y avísale a Daniel por WhatsApp si sientes mareo.';
  }
  if (gluLevel === 'high' && evaluation.bp?.alert) {
    return 'Siéntate tranquilo, toma agua pura y avísale de inmediato a Daniel por WhatsApp con estos dos valores.';
  }
  return 'Siéntate tranquilo 10 minutos, respira despacio y vuelve a medir. Avísale a Daniel por WhatsApp si tienes algún síntoma.';
}

export default function AlertModal({ alertData, config, onClose }) {
  if (!alertData) return null;

  const { record, evaluation } = alertData;
  const quien = record.usuario || 'Mamá';
  const motivoTexto = record.motivoAlerta ? ` Posible motivo: ${record.motivoAlerta}.` : '';

  const hasBPAlert = Boolean(evaluation.bp?.alert);
  const hasGluAlert = Boolean(evaluation.glu?.alert);

  let detalleLectura = `${record.sistolica}/${record.diastolica} mmHg`;
  if (hasGluAlert && record.glucosa) {
    const cond = record.condicionGlucosa ? ` (${record.condicionGlucosa})` : '';
    detalleLectura = hasBPAlert
      ? `${record.sistolica}/${record.diastolica} mmHg y azúcar en ${record.glucosa} mg/dL${cond}`
      : `azúcar en ${record.glucosa} mg/dL${cond} (tensión ${record.sistolica}/${record.diastolica} mmHg)`;
  }

  const textoWhatsApp = encodeURIComponent(
    `Hola Daniel, soy ${quien}. Acabo de registrar un valor fuera de rango (${evaluation.label}): ${detalleLectura}. Me siento: ${record.animo}.${motivoTexto}`
  );

  const phone = (config?.whatsapp || '').replace(/\D/g, '');
  const waUrl = phone
    ? `https://wa.me/${phone}?text=${textoWhatsApp}`
    : `https://wa.me/?text=${textoWhatsApp}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border-2 border-rose-300 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 text-rose-700">
            <div className="p-2.5 rounded-2xl bg-rose-100 shrink-0">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
                Alerta · {quien}
              </span>
              <h3 id="alert-modal-title" className="text-xl font-black text-slate-900 leading-tight">
                {evaluation.label}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Cerrar aviso"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-rose-50 rounded-2xl p-4 border border-rose-200 text-center space-y-1.5">
          <p className="text-xs font-bold uppercase text-rose-800">
            Lectura registrada para {quien}
          </p>

          <p className="text-2xl font-black text-rose-950">
            {record.sistolica}/{record.diastolica}{' '}
            <span className="text-sm font-bold">mmHg</span>
          </p>

          {record.glucosa && (
            <p className="text-xl font-black text-rose-900">
              Glucosa: {record.glucosa} <span className="text-sm font-bold">mg/dL</span>
              {record.condicionGlucosa ? (
                <span className="block text-xs font-bold text-rose-700">
                  ({record.condicionGlucosa})
                </span>
              ) : null}
            </p>
          )}

          {record.motivoAlerta && (
            <p className="text-xs font-bold text-rose-800 pt-1">
              Motivo: {record.motivoAlerta}
            </p>
          )}
        </div>

        <p className="text-sm text-slate-700 leading-relaxed font-medium">
          {getClinicalGuidance(evaluation)}
        </p>

        <div className="space-y-2.5 pt-1">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[50px] py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md transition"
          >
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
            Avisar a Daniel por WhatsApp
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition"
          >
            Entendido, cerrar aviso
          </button>
        </div>
      </div>
    </div>
  );
}