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
import EditRecordModal from './components/EditRecordModal';
import { getUserTheme } from './utils/themeConfig';
import {
  getConfig,
  getActiveUser,
  setActiveUser,
  getLocalRecords,
  getPendingCount,
  syncFromSheets,
  saveRecord,
  updateRecord,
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
  const [editingRecord, setEditingRecord] = useState(null);
  const toastTimer = useRef(null);

  const theme = useMemo(() => getUserTheme(activeUser), [activeUser]);
  const isPapa = theme.isPapa;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.themeAttr);
  }, [theme.themeAttr]);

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

    const lecturaTexto = payload.glucosa
      ? `${payload.sistolica}/${payload.diastolica}, glucosa ${payload.glucosa} mg/dL`
      : `${payload.sistolica}/${payload.diastolica} mmHg`;

    const sufijoOffline = result.synced
      ? ''
      : ' — guardado en el teléfono, subirá sin aviso cuando haya red';
    showToast(`Guardado para ${activeUser}: ${lecturaTexto}${sufijoOffline}`, payload.id);

    if (evaluation.alert) {
      setAlertModal({ record: recordWithUser, evaluation });
    }
  };

  const handleUpdateRecord = async (updatedRecord) => {
    const result = await updateRecord(updatedRecord, config.scriptUrl);
    setRecords(result.records);
    setPendingCount(result.pendingCount);
    setSyncStatus(result.synced ? 'synced' : 'offline');
    setEditingRecord(null);

    const sufijoOffline = result.synced ? '' : ' — pendiente de subir a la hoja';
    showToast(`Registro actualizado para ${updatedRecord.usuario}${sufijoOffline}.`);
  };

  const handleDeleteRecord = async (id) => {
    const result = await deleteRecord(id, config.scriptUrl);
    setRecords(result.records);
    setPendingCount(result.pendingCount);
    if (String(lastSavedId) === String(id)) {
      setLastSavedId(null);
    }
    showToast('Registro eliminado.');
  };

  const handleUndoLast = async () => {
    if (!lastSavedId) return;
    await handleDeleteRecord(lastSavedId);
    setAlertModal(null);
  };

  return (
    <div className={`min-h-screen transition-opacity duration-150 ${theme.pageBg}`}>
      <div className="max-w-md mx-auto px-4 pt-4">
        <header className={`mb-4 p-4 transition-colors duration-150 ${theme.heroSurface}`}>
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`p-2.5 rounded-xl border shrink-0 ${theme.heroIconBox}`}>
                {isPapa ? (
                  <Activity className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Sprout className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className={`text-2xl leading-tight text-white font-editorial ${theme.heroTitle}`}>
                  Hola, {activeUser}
                </h1>
                <p className="text-xs text-white/80 mt-0.5">{theme.heroSubtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={runSync}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 shrink-0"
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
                  <span>{pendingCount > 0 ? `Sin red (${pendingCount})` : 'Sin red'}</span>
                </>
              )}
            </button>
          </div>

          <div
            role="group"
            aria-label="Seleccionar perfil"
            className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/20"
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
                  className={`min-h-[48px] py-2.5 px-3 rounded-lg font-bold text-base flex items-center justify-center gap-2 transition-colors duration-150 ${
                    isSelected
                      ? 'bg-amber-500 text-zinc-950 shadow-xs'
                      : 'bg-white/10 text-white hover:bg-white/15'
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
            className={`mb-4 p-3.5 rounded-2xl text-white font-semibold flex items-center justify-between gap-2 shadow-sm ${
              isPapa ? 'bg-[#1e293b]' : 'bg-[#1f4d3a]'
            }`}
          >
            <span className="flex items-center gap-2 text-sm leading-snug">
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
              {toast}
            </span>
            {lastSavedId && (
              <button
                type="button"
                onClick={handleUndoLast}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 shrink-0"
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
          <SummaryView
            records={userRecords}
            config={config}
            activeUser={activeUser}
            onEditRecord={setEditingRecord}
            onDeleteRecord={handleDeleteRecord}
          />
        )}
      </div>

      <nav
        aria-label="Navegación principal"
        className={`fixed bottom-0 inset-x-0 z-30 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] ${theme.navSurface}`}
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-2">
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
                className={`min-h-[48px] py-2.5 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 font-bold text-xs sm:text-sm transition-colors duration-150 ${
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

      <EditRecordModal
        record={editingRecord}
        config={config}
        onSave={handleUpdateRecord}
        onClose={() => setEditingRecord(null)}
      />
    </div>
  );
}