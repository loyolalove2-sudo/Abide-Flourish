export const JOURNAL_YEAR = 2027;
export const MIN_DATE_KEY = '2027-01-01';
export const MAX_DATE_KEY = '2027-12-31';
export const TOTAL_DAYS_2027 = 365;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function isValid2027DateKey(dateKey: string | null | undefined): dateKey is string {
  if (!dateKey || !/^2027-\d{2}-\d{2}$/.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (y !== JOURNAL_YEAR || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(y, m - 1, d, 12, 0, 0, 0);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function getInitial2027DateKey(): string {
  const now = new Date();
  if (now.getFullYear() === JOURNAL_YEAR) {
    return formatDateKey(JOURNAL_YEAR, now.getMonth(), now.getDate());
  }
  return MIN_DATE_KEY;
}

export function getLocalTodayStamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function addDaysClamped(dateKey: string, delta: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  if (date.getFullYear() < JOURNAL_YEAR) return MIN_DATE_KEY;
  if (date.getFullYear() > JOURNAL_YEAR) return MAX_DATE_KEY;
  return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getDayOfYear(dateKey: string): number {
  const start = new Date(JOURNAL_YEAR, 0, 1, 12, 0, 0, 0);
  const current = parseDateKey(dateKey);
  const diffMs = current.getTime() - start.getTime();
  return Math.round(diffMs / 86400000) + 1;
}

export function getMonthIndex(dateKey: string): number {
  const [, m] = dateKey.split('-').map(Number);
  return Math.max(0, Math.min(11, (m || 1) - 1));
}

export function formatReadableDate(dateKey: string): {
  weekday: string;
  monthName: string;
  day: number;
  year: number;
  full: string;
  short: string;
} {
  const date = parseDateKey(dateKey);
  const weekday = WEEKDAY_NAMES[date.getDay()];
  const monthName = MONTH_NAMES[date.getMonth()];
  const monthShort = MONTH_SHORT_NAMES[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  return {
    weekday,
    monthName,
    day,
    year,
    full: `${weekday}, ${monthName} ${day}, ${year}`,
    short: `${monthShort} ${day}, ${year}`,
  };
}

export function getDaysInMonth2027(monthIndex: number): number {
  return new Date(JOURNAL_YEAR, monthIndex + 1, 0).getDate();
}

export interface CalendarCell {
  dateKey: string | null;
  day: number | null;
}

export function buildMonthGrid2027(monthIndex: number): CalendarCell[] {
  const firstWeekday = new Date(JOURNAL_YEAR, monthIndex, 1, 12, 0, 0, 0).getDay();
  const totalDays = getDaysInMonth2027(monthIndex);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ dateKey: null, day: null });
  }
  for (let day = 1; day <= totalDays; day++) {
    cells.push({ dateKey: formatDateKey(JOURNAL_YEAR, monthIndex, day), day });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateKey: null, day: null });
  }
  return cells;
}

export function formatTime12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad2(m)} ${period}`;
}
