const IST_TIMEZONE = 'Asia/Kolkata';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const monthYearFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIMEZONE,
  month: 'short',
  year: 'numeric',
});

const istDatePartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatINR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return inrFormatter.format(0);
  }
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(num);
}

function parseToDate(input: string | Date): Date | null {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Date-only YYYY-MM-DD: anchor to IST noon so timezone shifts never change the calendar date
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T12:00:00+05:30`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = parseToDate(value);
  if (!date) return '—';
  return dateFormatter.format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = parseToDate(value);
  if (!date) return '—';
  return dateTimeFormatter.format(date);
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = parseToDate(value);
  if (!date) return '—';
  return timeFormatter.format(date);
}

export function formatMonthYear(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = parseToDate(value);
  if (!date) return '—';
  return monthYearFormatter.format(date);
}

export function getISTTodayISO(now: Date = new Date()): string {
  return istDatePartsFormatter.format(now);
}

export function addDaysISO(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month, day + days));
  return utc.toISOString().slice(0, 10);
}

export function addMonthsMinusOneDayISO(isoDate: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);

  // Match PostgreSQL make_interval(months => n) clamping to last day of target month, then -1 day
  const targetMonthIndex = monthIndex + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);
  const plusMonths = new Date(Date.UTC(targetYear, normalizedMonth, clampedDay));
  plusMonths.setUTCDate(plusMonths.getUTCDate() - 1);
  return plusMonths.toISOString().slice(0, 10);
}

export function getISTMonthStartISO(now: Date = new Date()): string {
  const today = getISTTodayISO(now);
  return `${today.slice(0, 7)}-01`;
}

export function getISTMonthsAgoStartISO(monthsAgo: number, now: Date = new Date()): string {
  const today = getISTTodayISO(now);
  const [y, m] = today.split('-').map(Number);
  const targetMonthIndex = m - 1 - monthsAgo;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-01`;
}

export function getDefaultRenewalStartDate(currentEndDate: string | null | undefined, todayISO = getISTTodayISO()): string {
  if (!currentEndDate) return todayISO;
  if (currentEndDate < todayISO) return todayISO;
  return addDaysISO(currentEndDate, 1);
}
