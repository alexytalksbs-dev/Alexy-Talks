import { Lesson, WeekdayKey } from '../types';

export const TIMEZONE = 'America/Fortaleza';

export function getFortalezaNowParts(): {
  dateISO: string; // YYYY-MM-DD
  timeHHMM: string; // HH:MM
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  day: number; // 1..31
} {
  const now = new Date();
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateISO = dateFmt.format(now); // YYYY-MM-DD
  const [y, m, d] = dateISO.split('-').map(Number);
  const timeHHMM = timeFmt.format(now);
  return {
    dateISO,
    timeHHMM,
    monthKey: `${y}-${String(m).padStart(2, '0')}`,
    year: y,
    month: m,
    day: d,
  };
}

export function formatDateBR(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO || '—';
  const [y, m, d] = dateISO.split('-');
  return `${d}/${m}/${y}`;
}

export function formatMonthYearBR(monthKey: string): string {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const names = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  return `${names[m - 1] || ''} ${y}`;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

export function getWeekdayKey(dateISO: string): WeekdayKey {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const map: WeekdayKey[] = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  return map[day];
}

export const WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  seg: 'Segunda',
  ter: 'Terça',
  qua: 'Quarta',
  qui: 'Quinta',
  sex: 'Sexta',
  sab: 'Sábado',
  dom: 'Domingo',
};

export const WEEKDAY_SHORT: Record<WeekdayKey, string> = {
  seg: 'Seg',
  ter: 'Ter',
  qua: 'Qua',
  qui: 'Qui',
  sex: 'Sex',
  sab: 'Sáb',
  dom: 'Dom',
};

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getWeekRangeISO(dateISO: string): { start: string; end: string; days: string[] } {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = dt.getUTCDay(); // 0 Sun..6 Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = addDaysISO(dateISO, diffToMonday);
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(monday, i));
  return { start: days[0], end: days[6], days };
}

export function findTimeConflicts(
  lessons: Lesson[],
  date: string,
  startTime: string,
  durationMinutes: number,
  ignoreLessonId?: string
): Lesson[] {
  if (!date || !startTime || !durationMinutes) return [];
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + durationMinutes;

  return lessons.filter((l) => {
    if (l.id === ignoreLessonId) return false;
    if (l.date !== date) return false;
    if (l.status === 'cancelada' || l.status === 'reposta') return false;
    const lStart = timeToMinutes(l.startTime);
    const lEnd = lStart + l.durationMinutes;
    return startMin < lEnd && endMin > lStart;
  });
}

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  return `55${digits}`;
}

export function buildWhatsappBillingUrl(params: {
  whatsapp: string;
  studentName: string;
  amount: number;
  dueDate: string;
  referenceMonth: string;
  pixKey?: string;
}): string {
  const phone = sanitizeWhatsappNumber(params.whatsapp);
  const amountStr = formatCurrencyBRL(params.amount);
  const dueStr = formatDateBR(params.dueDate);
  const monthStr = formatMonthYearBR(params.referenceMonth);
  const pixPart = params.pixKey ? `\nChave Pix: ${params.pixKey}` : '';
  const message =
    `Olá, ${params.studentName}! Tudo bem?\n` +
    `Passando para lembrar sobre o pagamento das aulas de Business English (Alexy Talks) referente a ${monthStr}.\n` +
    `Valor: ${amountStr}\n` +
    `Vencimento: ${dueStr}${pixPart}\n\n` +
    `Qualquer dúvida, estou à disposição!`;
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
