import { AlertTriangle, MessageCircle, X } from 'lucide-react';

export default function AlertModal({ alertData, config, onClose }) {
  if (!alertData) return null;

  const { record, evaluation } = alertData;
  const quien = record.usuario || 'Mamá';
  const motivoTexto = record.motivoAlerta
    ? ` Posible motivo: ${record.motivoAlerta}.`
    : '';

  const textoWhatsApp = encodeURIComponent(
    `Hola Daniel, soy ${quien}. Me acabo de tomar la tensión y salió alta: ${record.sistolica}/${record.diastolica} mmHg (${evaluation.label}). Me siento: ${record.animo}.${motivoTexto}`
  );

  const phone = (config?.whatsapp || '').replace(/\D/g, '');
  const waUrl = phone
    ? `https://wa.me/${phone}?text=${textoWhatsApp}`
    : `https://wa.me/?text=${textoWhatsApp}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border-2 border-rose-300 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 text-rose-700">
            <div className="p-2.5 rounded-2xl bg-rose-100">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">
                Alerta · {quien}
              </span>
              <h3 className="text-xl font-black text-slate-900 leading-tight">
                {evaluation.label}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-rose-50 rounded-2xl p-4 border border-rose-200 text-center">
          <p className="text-xs font-bold uppercase text-rose-700">
            Lectura registrada para {quien}
          </p>
          <p className="text-3xl font-black text-rose-950 mt-1">
            {record.sistolica}/{record.diastolica}{' '}
            <span className="text-sm font-bold">mmHg</span>
          </p>
          {record.motivoAlerta && (
            <p className="text-xs font-bold text-rose-800 mt-1.5">
              Motivo: {record.motivoAlerta}
            </p>
          )}
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Siéntate tranquilo 10 minutos, respira despacio y vuelve a medir. Avísale a Daniel por WhatsApp si tienes algún síntoma.
        </p>

        <div className="space-y-2.5 pt-1">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md transition"
          >
            <MessageCircle className="w-5 h-5" />
            Avisar a Daniel por WhatsApp
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition"
          >
            Entendido, cerrar aviso
          </button>
        </div>
      </div>
    </div>
  );
}