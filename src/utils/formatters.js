const integerFormatter = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formatea un valor numérico como moneda sin decimales con separador de miles con punto.
 * Ejemplo: formatCurrency(150000) -> "$150.000"
 *
 * @param {number | string | null | undefined} value
 * @returns {string}
 */
export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') {
    return '$0';
  }

  const numericValue = typeof value === 'string' ? Number(value) : value;

  if (!Number.isFinite(numericValue)) {
    return '$0';
  }

  const rounded = Math.round(numericValue);
  if (rounded < 0) {
    return `-$${integerFormatter.format(Math.abs(rounded))}`;
  }

  return `$${integerFormatter.format(rounded)}`;
}

const shortDateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
});

/**
 * Formatea una fecha ISO en formato corto legible (ej. "28 nov").
 *
 * @param {string | Date | null | undefined} dateInput
 * @returns {string}
 */
export function formatShortDate(dateInput) {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return shortDateFormatter.format(date);
}

const fullDateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const shortMonthFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'short',
});

/**
 * Formatea un periodo 'YYYY-MM' en mes abreviado (ej. "nov").
 */
export function formatShortPeriodMonth(period) {
  if (!period) return '';
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  return shortMonthFormatter
    .format(new Date(y, m - 1, 1))
    .replace('.', '')
    .slice(0, 3);
}

/**
 * Calcula una fecha YYYY-MM-DD sumando meses a partir de hoy en hora local.
 */
export function addMonthsToTodayISO(monthsToAdd) {
  const date = new Date();
  date.setMonth(date.getMonth() + Number(monthsToAdd));
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Evalúa el estado de una garantía ('valid' | 'expiring_soon' | 'expired').
 */
export function getWarrantyStatus(warrantyDateStr) {
  if (!warrantyDateStr) return null;
  const parts = String(warrantyDateStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;

  const [year, month, day] = parts;
  const expiryDate = new Date(year, month - 1, day);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffDays = Math.round(
    (expiryDate.getTime() - todayStart.getTime()) / 86400000
  );
  const formattedDate = fullDateFormatter.format(expiryDate);

  if (diffDays < 0) {
    return {
      state: 'expired',
      daysLeft: diffDays,
      formattedDate,
      label: `Garantía vencida (${formattedDate})`,
    };
  }

  if (diffDays <= 30) {
    return {
      state: 'expiring_soon',
      daysLeft: diffDays,
      formattedDate,
      label:
        diffDays === 0
          ? `Vence hoy · ${formattedDate}`
          : `Vence pronto · ${formattedDate} (${diffDays}d)`,
    };
  }

  const remainingLabel =
    diffDays >= 60
      ? `quedan ${Math.floor(diffDays / 30)} meses`
      : `quedan ${diffDays} días`;

  return {
    state: 'valid',
    daysLeft: diffDays,
    formattedDate,
    label: `Garantía vigente · Vence ${formattedDate} (${remainingLabel})`,
  };
}

