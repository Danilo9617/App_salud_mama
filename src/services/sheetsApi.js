const STORAGE_KEY = 'salud_familia_records_v2';
const LEGACY_STORAGE_KEY = 'salud_familia_records_v1';
const OUTBOX_KEY = 'salud_familia_outbox_v1';
const CONFIG_KEY = 'salud_familia_config_v1';
const ACTIVE_USER_KEY = 'salud_familia_active_user_v1';

const DEFAULT_CONFIG = {
  scriptUrl:
    'https://script.google.com/macros/s/AKfycbzs8EaVBxVAvrNMWpHUu6cRJDKA1dyN4BC7T5p7t0RIB8630AklaivKC5dWQQwkbn3a-w/exec',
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
      scriptUrl: parsed.scriptUrl || DEFAULT_CONFIG.scriptUrl,
      whatsapp: parsed.whatsapp || DEFAULT_CONFIG.whatsapp
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function getLocalRecords() {
  const v2 = readStorageArray(STORAGE_KEY);
  if (v2.length > 0) return v2;

  const legacy = readStorageArray(LEGACY_STORAGE_KEY);
  if (legacy.length > 0) {
    writeStorageArray(STORAGE_KEY, legacy);
    return legacy;
  }
  return [];
}

export function getPendingCount() {
  return readStorageArray(OUTBOX_KEY).length;
}

function enqueueOutbox(op) {
  const queue = readStorageArray(OUTBOX_KEY);
  // Si se borra un registro que aún no había subido, simplemente sacarlo de la cola
  if (op.type === 'delete') {
    const wasPendingCreate = queue.some(
      (item) => item.type === 'create' && String(item.id) === String(op.id)
    );
    const filtered = queue.filter((item) => String(item.id) !== String(op.id));
    if (wasPendingCreate) {
      writeStorageArray(OUTBOX_KEY, filtered);
      return;
    }
    writeStorageArray(OUTBOX_KEY, [...filtered, op]);
    return;
  }
  writeStorageArray(OUTBOX_KEY, [...queue, op]);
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
    // 1. Subir primero cualquier toma guardada sin internet
    await flushOutbox(scriptUrl);

    // 2. Traer historial actualizado de Sheets
    const res = await fetch(scriptUrl);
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
        pulso: r.Pulso ? Number(r.Pulso) : null,
        glucosa: r.Glucosa ? Number(r.Glucosa) : null,
        condicionGlucosa: r.Condicion_Glucosa || '',
        estadoAlerta: r.Estado_Alerta || 'Controlada',
        motivoAlerta: r.Motivo_Alerta || ''
      }));

      // Conservar en vista local cualquier registro que siga pendiente en outbox
      const pendingCreates = readStorageArray(OUTBOX_KEY)
        .filter((op) => op.type === 'create')
        .map((op) => op.payload);

      const remoteIds = new Set(normalized.map((item) => String(item.id)));
      const localOnly = pendingCreates.filter((item) => !remoteIds.has(String(item.id)));

      const merged = [...normalized, ...localOnly];
      writeStorageArray(STORAGE_KEY, merged);

      return {
        records: merged,
        status: localOnly.length > 0 ? 'offline' : 'synced',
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
  const updated = [...current, record];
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

export async function deleteRecord(id, scriptUrl) {
  const current = getLocalRecords();
  const updated = current.filter((r) => String(r.id) !== String(id));
  writeStorageArray(STORAGE_KEY, updated);

  const deletePayload = { action: 'delete', id };

  if (!scriptUrl || !scriptUrl.startsWith('http') || !navigator.onLine) {
    enqueueOutbox({ type: 'delete', id, payload: deletePayload });
    return { records: updated, pendingCount: getPendingCount() };
  }

  try {
    await sendToSheets(scriptUrl, deletePayload);
  } catch (err) {
    console.warn('Borrado encolado para cuando vuelva la señal:', err);
    enqueueOutbox({ type: 'delete', id, payload: deletePayload });
  }

  return { records: updated, pendingCount: getPendingCount() };
}