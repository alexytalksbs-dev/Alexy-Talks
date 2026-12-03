import { HolidayItem, LevelDefinition, RecessItem } from '../types';
import { getWeekdayKey } from './dateFormat';

export const DEFAULT_2027_HOLIDAYS: HolidayItem[] = [
  { id: 'h-2027-01-01', date: '2027-01-01', name: 'Confraternização Universal', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-02-08', date: '2027-02-08', name: 'Carnaval', dashed: false, partialUntil: '', type: 'facultativo' },
  { id: 'h-2027-02-09', date: '2027-02-09', name: 'Carnaval', dashed: false, partialUntil: '', type: 'facultativo' },
  { id: 'h-2027-02-10', date: '2027-02-10', name: 'Quarta-feira de Cinzas (sem aula até 14h)', dashed: false, partialUntil: '14:00', type: 'facultativo' },
  { id: 'h-2027-03-19', date: '2027-03-19', name: 'Dia de São José (CE)', dashed: false, partialUntil: '', type: 'estadual' },
  { id: 'h-2027-03-25', date: '2027-03-25', name: 'Data Magna do Ceará', dashed: true, partialUntil: '', type: 'estadual' },
  { id: 'h-2027-03-26', date: '2027-03-26', name: 'Sexta-feira Santa', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-04-21', date: '2027-04-21', name: 'Tiradentes', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-05-01', date: '2027-05-01', name: 'Dia do Trabalho', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-05-27', date: '2027-05-27', name: 'Corpus Christi', dashed: false, partialUntil: '', type: 'facultativo' },
  { id: 'h-2027-09-07', date: '2027-09-07', name: 'Independência do Brasil', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-10-12', date: '2027-10-12', name: 'Nossa Senhora Aparecida', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-11-02', date: '2027-11-02', name: 'Finados', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-11-15', date: '2027-11-15', name: 'Proclamação da República', dashed: false, partialUntil: '', type: 'nacional' },
  { id: 'h-2027-11-20', date: '2027-11-20', name: 'Consciência Negra', dashed: false, partialUntil: '', type: 'nacional' },
];

export const DEFAULT_2027_RECESSES: RecessItem[] = [
  { id: 'r-2027-12', startDate: '2027-12-01', endDate: '2027-12-31', name: 'Recesso de Dezembro' },
];

export const DEFAULT_LEVELS: LevelDefinition[] = [
  {
    number: 1,
    name: 'Nível 1 · Fundamentos Executivos',
    description: 'Estrutura essencial para reuniões, e-mails objetivos e apresentações breves.',
  },
  {
    number: 2,
    name: 'Nível 2 · Comunicação Corporativa',
    description: 'Negociações, liderança de reuniões, relatórios e argumentação profissional.',
  },
  {
    number: 3,
    name: 'Avançado',
    description: 'Fluência executiva em C-level, apresentações estratégicas e mediação internacional.',
  },
];

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const EXPECTED_2027_COUNTS = [16, 13, 18, 16, 16, 18, 17, 18, 17, 15, 16, 0];

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function getHolidayForDate(dateISO: string, holidays: HolidayItem[]): HolidayItem | undefined {
  return holidays.find((h) => h.date === dateISO);
}

export function getRecessForDate(dateISO: string, recesses: RecessItem[]): RecessItem | undefined {
  return recesses.find((r) => dateISO >= r.startDate && dateISO <= r.endDate);
}

export function isTeachingDay(
  dateISO: string,
  holidays: HolidayItem[],
  recesses: RecessItem[]
): boolean {
  const [y, m] = dateISO.split('-').map(Number);
  if (y === 2027 && m === 12) return false; // Period is Jan to Nov
  const wd = getWeekdayKey(dateISO);
  if (!['seg', 'ter', 'qua', 'qui'].includes(wd)) return false;
  if (getHolidayForDate(dateISO, holidays)) return false;
  if (getRecessForDate(dateISO, recesses)) return false;
  return true;
}

export function countTeachingDaysInMonth(
  year: number,
  monthIndex0: number,
  holidays: HolidayItem[],
  recesses: RecessItem[]
): number {
  const totalDays = getDaysInMonth(year, monthIndex0);
  let count = 0;
  for (let d = 1; d <= totalDays; d++) {
    const iso = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (isTeachingDay(iso, holidays, recesses)) {
      count++;
    }
  }
  return count;
}

export function countTeachingDays2027Total(
  holidays: HolidayItem[],
  recesses: RecessItem[]
): { monthly: number[]; total: number } {
  const monthly = Array.from({ length: 12 }, (_, m) =>
    countTeachingDaysInMonth(2027, m, holidays, recesses)
  );
  const total = monthly.reduce((acc, n) => acc + n, 0);
  return { monthly, total };
}
