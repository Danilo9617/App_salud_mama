import { useState, useEffect, useRef, useMemo, useCallback, startTransition } from 'react';
import {
  PlusCircle,
  BarChart3,
  CalendarDays,
  Check,
  RotateCcw,
  Sprout,
  Activity,
  CloudCheck,
  CloudOff,
  RefreshCw
} from 'lucide-react';
import RegisterForm from './components/RegisterForm';
import SummaryView from './components/SummaryView';
import CalendarView from './components/CalendarView';
import AlertModal from './components/AlertModal';
import { BotanicalHeaderArt, ModernTechHeaderArt } from './components/ThemeDecorations';
import { getUserTheme } from './utils/themeConfig';
import {
  getConfig,
  getActiveUser,
  setActiveUser,
  getLocalRecords,
  getPendingCount,
  syncFromSheets,
  saveRecord,
  deleteRecord
} from './services/sheetsApi';

export default function App() {
  const [tab, setTab] = useState('register');
  const [activeUser, setUserState] = useState(() => getActiveUser());
  const [config] = useState(() => getConfig());
  const [records, setRecords] = useState(() => getLocalRecords());
  const [syncStatus, setSyncStatus] = useState('syncing');
  const [pendingCount, setPendingCount] = useState(() => getPendingCount());
  const [toast, setToast] = useState('');
  const [lastSavedId, setLastSavedId] = useState(null);
  const [alertModal, setAlertModal] = useState(null);
  const toastTimer = useRef(null);

  const theme = useMemo(() => getUserTheme(activeUser), [activeUser]);
  const isPapa = theme.isPapa;

  const runSync = useCallback(() => {
    if (!config.scriptUrl) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    syncFromSheets(config.scriptUrl).then((res) => {
      setRecords(res.records);
      setSyncStatus(res.status);
      setPendingCount(res.pendingCount ?? getPendingCount());
    });
  }, [config.scriptUrl]);

  useEffect(() => {
    runSync();
    window.addEventListener('online', runSync);
    const handleOffline = () => setSyncStatus('offline');
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', runSync);
      window.removeEventListener('offline', handleOffline);
    };
  }, [runSync]);

  const handleSelectUser = (user) => {
    setActiveUser(user);
    startTransition(() => {
      setUserState(user);
    });
  };

  const handleSelectTab = (nextTab) => {
    startTransition(() => {
      setTab(nextTab);
    });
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
    }, undoId ? 12000 : 3500);
  };

  const handleSaveRecord = async (payload, evaluation) => {
    const recordWithUser = { ...payload, usuario: activeUser };
    const result = await saveRecord(recordWithUser, config.scriptUrl);
    setRecords(result.records);
    setPendingCount(result.pendingCount);
    setSyncStatus(result.synced ? 'synced' : 'offline');

    const resumenLectura = payload.glucosa
      ? `${payload.sistolica}/${payload.diastolica} · ${payload.glucosa} mg/dL`
      : `${payload.sistolica}/${payload.diastolica}`;

    const sufijoOffline = result.synced ? '' : ' (guardado local, subirá al haber señal)';
    showToast(`¡Guardado para ${activeUser}! (${resumenLectura})${sufijoOffline}`, payload.id);

    if (evaluation.alert) {
      setAlertModal({ record: recordWithUser, evaluation });
    }
  };

  const handleUndoLast = async () => {
    if (!lastSavedId) return;
    const result = await deleteRecord(lastSavedId, config.scriptUrl);
    setRecords(result.records);
    setPendingCount(result.pendingCount);
    setAlertModal(null);
    showToast('Toma borrada. Puedes volver a anotarla.');
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${theme.pageBg}`}>
      <div className="max-w-md mx-auto px-4 pt-4">
        {/* ENCABEZADO HERO */}
        <header
          className={`relative overflow-hidden mb-4 p-5 transition-all duration-300 ${theme.heroSurface}`}
        >
          {isPapa ? <ModernTechHeaderArt /> : <BotanicalHeaderArt />}

          <div className="relative z-10 flex items-start justify-between gap-2 mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-2xl backdrop-blur-xs border ${theme.heroIconBox}`}>
                {isPapa ? (
                  <Activity className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <Sprout className="w-6 h-6" aria-hidden="true" />
                )}
              </div>
              <div>
                <h1 className={`text-2xl tracking-tight leading-none text-white ${theme.heroTitle}`}>
                  Hola, {activeUser}
                </h1>
                <p className="text-xs font-medium text-white/85 mt-1">{theme.heroSubtitle}</p>
              </div>
            </div>

            {/* Indicador de estado de red y cola offline */}
            <button
              type="button"
              onClick={runSync}
              title="Tocar para sincronizar"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white/95 border border-white/20 shrink-0"
              aria-live="polite"
            >
              {syncStatus === 'syncing' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Sincronizando</span>
                </>
              ) : syncStatus === 'synced' && pendingCount === 0 ? (
                <>
                  <CloudCheck className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Al día</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>
                    {pendingCount > 0 ? `Sin red (${pendingCount})` : 'Sin red'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Selector Mamá / Papá */}
          <div
            role="group"
            aria-label="Seleccionar perfil"
            className="relative z-10 grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 shadow-inner"
          >
            {['Mamá', 'Papá'].map((person) => {
              const isSelected = activeUser === person;
              const Icon = person === 'Mamá' ? Sprout : Activity;
              return (
                <button
                  key={person}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectUser(person)}
                  className={`min-h-[48px] py-2.5 rounded-xl font-extrabold text-base transition-all flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    isSelected
                      ? person === 'Mamá'
                        ? 'bg-amber-600 text-white shadow-md ring-2 ring-white/85'
                        : 'bg-amber-400 text-zinc-950 shadow-md ring-2 ring-white/85'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{person}</span>
                </button>
              );
            })}
          </div>
        </header>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-4 p-3.5 rounded-2xl text-white font-bold flex items-center justify-between gap-2 shadow-lg ${
              isPapa ? 'bg-[#2B323C]' : 'bg-[#2E5A44]'
            }`}
          >
            <span className="flex items-center gap-2 text-sm sm:text-base">
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
              {toast}
            </span>
            {lastSavedId && (
              <button
                type="button"
                onClick={handleUndoLast}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-bold flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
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
          <CalendarView records={userRecords} config={config} activeUser={activeUser} />
        )}
        {tab === 'summary' && (
          <SummaryView records={userRecords} config={config} activeUser={activeUser} />
        )}
      </div>

      {/* BARRA DE NAVEGACIÓN INFERIOR */}
      <nav
        aria-label="Navegación principal"
        className={`fixed bottom-0 inset-x-0 z-30 backdrop-blur-md px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(0,0,0,0.06)] ${theme.navSurface}`}
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-2.5">
          {[
            { id: 'register', label: 'Registrar', icon: PlusCircle },
            { id: 'calendar', label: 'Calendario', icon: CalendarDays },
            { id: 'summary', label: 'Resumen', icon: BarChart3 }
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectTab(item.id)}
                className={`min-h-[48px] py-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-extrabold text-xs sm:text-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  active ? theme.navActive : theme.navInactive
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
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