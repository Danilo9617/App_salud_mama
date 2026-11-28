import { useState, useEffect, useRef, useMemo } from 'react';
import { PlusCircle, BarChart3, CalendarDays, Check, RotateCcw, Sprout, Activity } from 'lucide-react';
import RegisterForm from './components/RegisterForm';
import SummaryView from './components/SummaryView';
import CalendarView from './components/CalendarView';
import AlertModal from './components/AlertModal';
import { BotanicalHeaderArt, ModernTechHeaderArt } from './components/ThemeDecorations';
import {
  getConfig,
  getActiveUser,
  setActiveUser,
  getLocalRecords,
  syncFromSheets,
  saveRecord,
  deleteRecord
} from './services/sheetsApi';

export default function App() {
  const [tab, setTab] = useState('register');
  const [activeUser, setUserState] = useState(() => getActiveUser());
  const [config] = useState(() => getConfig());
  const [records, setRecords] = useState(() => getLocalRecords());
  const [toast, setToast] = useState('');
  const [lastSavedId, setLastSavedId] = useState(null);
  const [alertModal, setAlertModal] = useState(null);
  const toastTimer = useRef(null);

  const isPapa = activeUser === 'Papá';

  useEffect(() => {
    if (config.scriptUrl) {
      syncFromSheets(config.scriptUrl).then(setRecords);
    }
  }, [config.scriptUrl]);

  const handleSelectUser = (user) => {
    setUserState(user);
    setActiveUser(user);
  };

  const userRecords = useMemo(
    () => records.filter((r) => (r.usuario || 'Mamá') === activeUser),
    [records, activeUser]
  );

  const showToast = (msg, undoId = null) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    setLastSavedId(undoId);
    toastTimer.current = setTimeout(() => {
      setToast('');
      setLastSavedId(null);
    }, undoId ? 12000 : 3000);
  };

  const handleSaveRecord = async (payload, evaluation) => {
    const recordWithUser = { ...payload, usuario: activeUser };
    const updated = await saveRecord(recordWithUser, config.scriptUrl);
    setRecords(updated);
    showToast(
      `¡Guardado para ${activeUser}! (${payload.sistolica}/${payload.diastolica})`,
      payload.id
    );
    if (evaluation.alert) {
      setAlertModal({ record: recordWithUser, evaluation });
    }
  };

  const handleUndoLast = async () => {
    if (!lastSavedId) return;
    const updated = await deleteRecord(lastSavedId, config.scriptUrl);
    setRecords(updated);
    setAlertModal(null);
    showToast('Toma borrada. Puedes volver a anotarla.');
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 font-sans ${
        isPapa
          ? 'bg-gradient-to-b from-[#E7E9ED] via-[#F2F3F5] to-[#EAECEF] text-zinc-900'
          : 'bg-gradient-to-b from-[#E5E2D5] via-[#EFECE2] to-[#E6E8DD] text-stone-900'
      }`}
    >
      <div className="max-w-md mx-auto px-4 pt-4">
        {/* ENCABEZADO HERO */}
        <header
          className={`relative overflow-hidden mb-4 p-5 transition-all duration-300 ${
            isPapa
              ? 'rounded-3xl bg-gradient-to-br from-[#1F242B] via-[#2B323C] to-[#3B434F] text-white shadow-lg shadow-zinc-900/15'
              : 'rounded-[30px] bg-gradient-to-br from-[#234234] via-[#2D5342] to-[#3B624E] text-[#FDFBF7] shadow-lg shadow-stone-900/15'
          }`}
        >
          {isPapa ? <ModernTechHeaderArt /> : <BotanicalHeaderArt />}

          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-2xl backdrop-blur-xs border ${
                  isPapa
                    ? 'bg-amber-400/15 border-amber-300/30 text-amber-300'
                    : 'bg-white/15 border-white/25 text-white'
                }`}
              >
                {isPapa ? <Activity className="w-6 h-6" /> : <Sprout className="w-6 h-6" />}
              </div>
              <div>
                <h1
                  className={`text-2xl tracking-tight leading-none text-white ${
                    isPapa ? 'font-black' : 'font-serif font-bold'
                  }`}
                >
                  Hola, {activeUser}
                </h1>
                <p className="text-xs font-medium text-white/80 mt-1">
                  {isPapa
                    ? 'Panel personal de salud y bienestar'
                    : 'Tu cuaderno diario de bienestar'}
                </p>
              </div>
            </div>
          </div>

          {/* Selector Mamá / Papá con alto contraste y minimalismo */}
          <div className="relative z-10 grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 shadow-inner">
            {['Mamá', 'Papá'].map((person) => {
              const isSelected = activeUser === person;
              return (
                <button
                  key={person}
                  type="button"
                  onClick={() => handleSelectUser(person)}
                  className={`py-2.5 rounded-xl font-extrabold text-base transition-all flex items-center justify-center gap-2 ${
                    isSelected
                      ? person === 'Mamá'
                        ? 'bg-amber-600 text-white shadow-md ring-2 ring-white/80'
                        : 'bg-amber-500 text-zinc-950 shadow-md ring-2 ring-white/80'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                  }`}
                >
                  <span>{person === 'Mamá' ? '🌿' : '🧭'}</span>
                  <span>{person}</span>
                </button>
              );
            })}
          </div>
        </header>

        {toast && (
          <div
            className={`mb-4 p-3.5 rounded-2xl text-white font-bold flex items-center justify-between gap-2 shadow-lg ${
              isPapa ? 'bg-[#2B323C]' : 'bg-[#2E5A44]'
            }`}
          >
            <span className="flex items-center gap-2 text-base">
              <Check className="w-5 h-5 shrink-0" />
              {toast}
            </span>
            {lastSavedId && (
              <button
                type="button"
                onClick={handleUndoLast}
                className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-bold flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                Corregir
              </button>
            )}
          </div>
        )}

        {tab === 'register' && (
          <RegisterForm
            config={config}
            records={userRecords}
            activeUser={activeUser}
            onSave={handleSaveRecord}
          />
        )}
        {tab === 'calendar' && (
          <CalendarView
            records={userRecords}
            config={config}
            activeUser={activeUser}
          />
        )}
        {tab === 'summary' && (
          <SummaryView
            records={userRecords}
            config={config}
            activeUser={activeUser}
          />
        )}
      </div>

      {/* BARRA DE NAVEGACIÓN INFERIOR */}
      <nav
        className={`fixed bottom-0 inset-x-0 backdrop-blur-md px-3 py-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.06)] ${
          isPapa
            ? 'bg-white/95 border-t border-zinc-200'
            : 'bg-[#FDFBF7]/95 border-t border-[#DED6C3]'
        }`}
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-2">
          <button
            onClick={() => setTab('register')}
            className={`py-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-extrabold text-xs sm:text-sm transition-all ${
              tab === 'register'
                ? isPapa
                  ? 'bg-[#232931] text-white shadow-sm'
                  : 'bg-[#234234] text-[#FDFBF7] shadow-sm'
                : isPapa
                ? 'bg-zinc-100 text-zinc-600'
                : 'bg-[#EFE9DC] text-stone-700'
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            <span>Registrar</span>
          </button>

          <button
            onClick={() => setTab('calendar')}
            className={`py-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-extrabold text-xs sm:text-sm transition-all ${
              tab === 'calendar'
                ? isPapa
                  ? 'bg-[#232931] text-white shadow-sm'
                  : 'bg-[#234234] text-[#FDFBF7] shadow-sm'
                : isPapa
                ? 'bg-zinc-100 text-zinc-600'
                : 'bg-[#EFE9DC] text-stone-700'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span>Calendario</span>
          </button>

          <button
            onClick={() => setTab('summary')}
            className={`py-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-extrabold text-xs sm:text-sm transition-all ${
              tab === 'summary'
                ? isPapa
                  ? 'bg-[#232931] text-white shadow-sm'
                  : 'bg-[#234234] text-[#FDFBF7] shadow-sm'
                : isPapa
                ? 'bg-zinc-100 text-zinc-600'
                : 'bg-[#EFE9DC] text-stone-700'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Resumen</span>
          </button>
        </div>
      </nav>

      <AlertModal
        alertData={alertModal}
        config={config}
        onClose={() => setAlertModal(null)}
      />
    </div>
  );
}