const STORAGE_KEY = 'salud_familia_records_v2';
const LEGACY_STORAGE_KEY = 'salud_familia_records_v1';
const OUTBOX_KEY = 'salud_familia_outbox_v1';
const CONFIG_KEY = 'salud_familia_config_v1';
const ACTIVE_USER_KEY = 'salud_familia_active_user_v1';

const ENV_SCRIPT_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SHEETS_URL
    ? String(import.meta.env.VITE_SHEETS_URL).trim()
    : '';

const DEFAULT_CONFIG = {
  scriptUrl: ENV_SCRIPT_URL,
  whatsapp: '573013179537',
  targetSys: 139,
  targetDia: 89,
  highSys: 160,
  highDia: 100
};

function readStorageArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorageArray(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

function dedupeById(list) {
  const map = new Map();
  for (const item of list) {
    if (!item) continue;
    const key =
      item.id !== undefined && item.id !== null && item.id !== ''
        ? String(item.id)
        : `${item.usuario || 'Mamá'}_${item.fecha}_${item.hora}_${Math.random()}`;
    map.set(key, item);
  }
  return Array.from(map.values());
}

export function getActiveUser() {
  try {
    return localStorage.getItem(ACTIVE_USER_KEY) || 'Mamá';
  } catch {
    return 'Mamá';
  }
}

export function setActiveUser(user) {
  try {
    localStorage.setItem(ACTIVE_USER_KEY, user);
  } catch {
    // Ignorar fallo en modo privado estricto
  }
}

export function getConfig() {
  try {
    const saved = localStorage.getItem(CONFIG_KEY);
    if (!saved) return DEFAULT_CONFIG;
    const parsed = JSON.parse(saved);
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      scriptUrl: ENV_SCRIPT_URL || parsed.scriptUrl || DEFAULT_CONFIG.scriptUrl,
      whatsapp: parsed.whatsapp || DEFAULT_CONFIG.whatsapp
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function getLocalRecords() {
  const v2 = readStorageArray(STORAGE_KEY);
  if (v2.length > 0) return dedupeById(v2);

  const legacy = readStorageArray(LEGACY_STORAGE_KEY);
  if (legacy.length > 0) {
    const cleaned = dedupeById(legacy);
    writeStorageArray(STORAGE_KEY, cleaned);
    return cleaned;
  }
  return [];
}

export function getPendingCount() {
  return readStorageArray(OUTBOX_KEY).length;
}

function enqueueOutbox(op) {
  const queue = readStorageArray(OUTBOX_KEY);
  const opId = String(op.id);

  if (op.type === 'delete') {
    const wasPendingCreate = queue.some(
      (item) => item.type === 'create' && String(item.id) === opId
    );
    const filtered = queue.filter((item) => String(item.id) !== opId);
    if (wasPendingCreate) {
      writeStorageArray(OUTBOX_KEY, filtered);
      return;
    }
    writeStorageArray(OUTBOX_KEY, [...filtered, op]);
    return;
  }

  if (op.type === 'update') {
    const pendingCreate = queue.find(
      (item) => item.type === 'create' && String(item.id) === opId
    );
    if (pendingCreate) {
      const updatedQueue = queue.map((item) =>
        item.type === 'create' && String(item.id) === opId
          ? { ...item, payload: op.payload.record }
          : item
      );
      writeStorageArray(OUTBOX_KEY, updatedQueue);
      return;
    }
    const filtered = queue.filter(
      (item) => !(item.type === 'update' && String(item.id) === opId)
    );
    writeStorageArray(OUTBOX_KEY, [...filtered, op]);
    return;
  }

  const withoutSameCreate = queue.filter(
    (item) => !(item.type === 'create' && String(item.id) === opId)
  );
  writeStorageArray(OUTBOX_KEY, [...withoutSameCreate, op]);
}

async function sendToSheets(scriptUrl, payload) {
  await fetch(scriptUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
}

export async function flushOutbox(scriptUrl) {
  const queue = readStorageArray(OUTBOX_KEY);
  if (!queue.length) return { flushed: 0, remaining: 0 };
  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    return { flushed: 0, remaining: queue.length };
  }

  const remaining = [];
  let flushed = 0;

  for (const op of queue) {
    try {
      await sendToSheets(scriptUrl, op.payload);
      flushed += 1;
    } catch {
      remaining.push(op);
    }
  }

  writeStorageArray(OUTBOX_KEY, remaining);
  return { flushed, remaining: remaining.length };
}

export async function syncFromSheets(scriptUrl) {
  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    return {
      records: getLocalRecords(),
      status: 'offline',
      pendingCount: getPendingCount()
    };
  }

  try {
    await flushOutbox(scriptUrl);

    const res = await fetch(scriptUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (data.status === 'ok' && Array.isArray(data.records)) {
      const normalized = data.records.map((r) => ({
        id: r.ID,
        usuario: r.Usuario || 'Mamá',
        fecha: r.Fecha,
        hora: r.Hora,
        jornada: r.Jornada,
        animo: r.Animo,
        sistolica: Number(r.Sistolica),
        diastolica: Number(r.Diastolica),
        pulso: r.Pulso !== '' && r.Pulso != null ? Number(r.Pulso) : null,
        glucosa: r.Glucosa !== '' && r.Glucosa != null ? Number(r.Glucosa) : null,
        condicionGlucosa: r.Condicion_Glucosa || '',
        estadoAlerta: r.Estado_Alerta || 'Controlada',
        motivoAlerta: r.Motivo_Alerta || ''
      }));

      const queue = readStorageArray(OUTBOX_KEY);
      const pendingDeletes = new Set(
        queue.filter((op) => op.type === 'delete').map((op) => String(op.id))
      );
      const pendingUpdates = new Map(
        queue
          .filter((op) => op.type === 'update')
          .map((op) => [String(op.id), op.payload.record])
      );
      const pendingCreates = queue
        .filter((op) => op.type === 'create')
        .map((op) => op.payload);

      const remoteFiltered = normalized
        .filter((r) => !pendingDeletes.has(String(r.id)))
        .map((r) => pendingUpdates.get(String(r.id)) || r);

      const merged = dedupeById([...remoteFiltered, ...pendingCreates]);
      writeStorageArray(STORAGE_KEY, merged);

      return {
        records: merged,
        status: queue.length > 0 ? 'offline' : 'synced',
        pendingCount: getPendingCount()
      };
    }
  } catch (e) {
    console.warn('Sin conexión a Sheets, usando caché local:', e);
  }

  return {
    records: getLocalRecords(),
    status: 'offline',
    pendingCount: getPendingCount()
  };
}

export async function saveRecord(record, scriptUrl) {
  const current = getLocalRecords();
  const updated = dedupeById([...current, record]);
  writeStorageArray(STORAGE_KEY, updated);

  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    enqueueOutbox({ type: 'create', id: record.id, payload: record });
    return { records: updated, synced: false, pendingCount: getPendingCount() };
  }

  try {
    await sendToSheets(scriptUrl, record);
    return { records: updated, synced: true, pendingCount: getPendingCount() };
  } catch (err) {
    console.warn('Guardado en cola offline por fallo de red:', err);
    enqueueOutbox({ type: 'create', id: record.id, payload: record });
    return { records: updated, synced: false, pendingCount: getPendingCount() };
  }
}

export async function updateRecord(updatedRecord, scriptUrl) {
  const current = getLocalRecords();
  const updated = dedupeById(
    current.map((r) => (String(r.id) === String(updatedRecord.id) ? updatedRecord : r))
  );
  writeStorageArray(STORAGE_KEY, updated);

  const updatePayload = { action: 'update', id: updatedRecord.id, record: updatedRecord };

  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    enqueueOutbox({ type: 'update', id: updatedRecord.id, payload: updatePayload });
    return { records: updated, synced: false, pendingCount: getPendingCount() };
  }

  try {
    await sendToSheets(scriptUrl, updatePayload);
    return { records: updated, synced: true, pendingCount: getPendingCount() };
  } catch (err) {
    console.warn('Edición encolada por fallo de red:', err);
    enqueueOutbox({ type: 'update', id: updatedRecord.id, payload: updatePayload });
    return { records: updated, synced: false, pendingCount: getPendingCount() };
  }
}

export async function deleteRecord(id, scriptUrl) {
  const current = getLocalRecords().filter((r) => String(r.id) !== String(id));
  writeStorageArray(STORAGE_KEY, current);

  const deletePayload = { action: 'delete', id };

  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    enqueueOutbox({ type: 'delete', id, payload: deletePayload });
    return { records: current, pendingCount: getPendingCount() };
  }

  try {
    await sendToSheets(scriptUrl, deletePayload);
  } catch (err) {
    console.warn('Borrado encolado para cuando vuelva la señal:', err);
    enqueueOutbox({ type: 'delete', id, payload: deletePayload });
  }

  return { records: current, pendingCount: getPendingCount() };
}