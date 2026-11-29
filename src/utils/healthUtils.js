export function getLocalDateTimeInfo(date = new Date()) {
  const hour = date.getHours();
  let jornada = 'Noche';
  if (hour >= 5 && hour < 12) jornada = 'Mañana';
  else if (hour >= 12 && hour < 18) jornada = 'Tarde';

  const fecha = date.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const hora = date.toLocaleTimeString('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  const fechaLarga = date.toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return { fecha, hora, jornada, fechaLarga, timestamp: date.getTime() };
}

export function normalizeLocalDay(rawFecha) {
  if (!rawFecha) return '';
  const str = String(rawFecha).trim();

  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return str;
}

export function formatDayLabel(ymd) {
  if (!ymd || !ymd.includes('-')) return ymd;
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short'
  });
}

export function diffDaysFromToday(ymd) {
  if (!ymd || !ymd.includes('-')) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - target) / (1000 * 60 * 60 * 24));
}

export function evaluateBP(
  sys,
  dia,
  thresholds = { targetSys: 139, targetDia: 89, highSys: 160, highDia: 100 }
) {
  const s = Number(sys);
  const d = Number(dia);

  if (s >= 180 || d >= 120) {
    return { level: 'crisis', label: 'Crisis Hipertensiva', color: 'red', alert: true };
  }
  if (s >= thresholds.highSys || d >= thresholds.highDia) {
    return { level: 'high', label: 'Tensión Alta', color: 'orange', alert: true };
  }
  if (s < 100 || d < 60) {
    return { level: 'low', label: 'Tensión Baja', color: 'blue', alert: true };
  }
  if (s > thresholds.targetSys || d > thresholds.targetDia) {
    return { level: 'elevated', label: 'Un poco elevada', color: 'amber', alert: false };
  }
  return { level: 'normal', label: 'Controlada', color: 'emerald', alert: false };
}

export function evaluateGlucose(val, condicion = '') {
  const num = Number(val);
  if (!num || num <= 0) return null;

  const isFasting = String(condicion).toLowerCase().includes('ayuna');
  if (isFasting) {
    if (num < 70) {
      return {
        level: 'low',
        label: 'Azúcar Baja (Ayunas)',
        badgeColor: 'text-sky-900 bg-sky-50 border-sky-200',
        alert: true
      };
    }
    if (num < 100) {
      return {
        level: 'normal',
        label: 'Normal (Ayunas)',
        badgeColor: 'text-emerald-800 bg-emerald-50 border-emerald-200',
        alert: false
      };
    }
    if (num <= 125) {
      return {
        level: 'elevated',
        label: 'Elevada (Ayunas)',
        badgeColor: 'text-amber-900 bg-amber-50 border-amber-200',
        alert: false
      };
    }
    return {
      level: 'high',
      label: 'Azúcar Alta (Ayunas)',
      badgeColor: 'text-rose-900 bg-rose-50 border-rose-200',
      alert: true
    };
  }

  if (num < 70) {
    return {
      level: 'low',
      label: 'Azúcar Baja',
      badgeColor: 'text-sky-900 bg-sky-50 border-sky-200',
      alert: true
    };
  }
  if (num < 140) {
    return {
      level: 'normal',
      label: 'Normal',
      badgeColor: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      alert: false
    };
  }
  if (num <= 199) {
    return {
      level: 'elevated',
      label: 'Elevada',
      badgeColor: 'text-amber-900 bg-amber-50 border-amber-200',
      alert: false
    };
  }
  return {
    level: 'high',
    label: 'Azúcar Alta',
    badgeColor: 'text-rose-900 bg-rose-50 border-rose-200',
    alert: true
  };
}

export function evaluateRecord(sys, dia, glucosa, condicionGlucosa, thresholds) {
  const bp = evaluateBP(sys, dia, thresholds);
  const glu = evaluateGlucose(glucosa, condicionGlucosa);
  const alert = Boolean(bp.alert || glu?.alert);

  let combinedLabel = bp.label;
  if (glu && glu.level !== 'normal') {
    combinedLabel = bp.level === 'normal' ? glu.label : `${bp.label} · ${glu.label}`;
  }

  return {
    bp,
    glu,
    alert,
    label: combinedLabel,
    needsSurvey: bp.level !== 'normal' || Boolean(glu && glu.level !== 'normal')
  };
}

export function isRecordAttentionNeeded(record, config) {
  const sysHigh = Number(record.sistolica) > (config?.targetSys || 139);
  const diaHigh = Number(record.diastolica) > (config?.targetDia || 89);
  const glu = evaluateGlucose(record.glucosa, record.condicionGlucosa);
  const gluAttention = Boolean(glu && glu.level !== 'normal');
  return sysHigh || diaHigh || gluAttention;
}