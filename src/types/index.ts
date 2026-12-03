export type StudentType = 'aluno' | 'turma';
export type BillingMode = 'mensal' | 'por_aula';
export type WeekdayKey = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';

export type LessonStatus = 'agendada' | 'realizada' | 'falta' | 'cancelada' | 'reposta';
export type MakeupCancelledBy = 'aluno' | 'professor' | 'feriado';
export type MakeupStatus = 'pendente' | 'agendada' | 'concluida' | 'expirada';

export type PaymentMethod = 'pix' | 'cartao' | 'transferencia' | 'boleto' | 'dinheiro';
export type PaymentStatus = 'pago' | 'pendente' | 'atrasado';

export type PageId =
  | 'painel'
  | 'calendario'
  | 'agenda'
  | 'alunos'
  | 'reposicoes'
  | 'anotacoes'
  | 'financeiro'
  | 'frequencia'
  | 'configuracoes';

export interface Student {
  id: string;
  ownerId: string;
  type: StudentType;
  name: string;
  whatsapp: string;
  email: string;
  level: number; // 1 | 2 | 3
  goal: string;
  startDate: string; // YYYY-MM-DD
  billingMode: BillingMode;
  feeAmount: number;
  dueDay: number;
  defaultDays: WeekdayKey[];
  defaultStartTime: string; // HH:MM or ''
  defaultDuration: number;
  defaultLink: string;
  active: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Lesson {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  studentType: StudentType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  meetingLink: string;
  status: LessonStatus;
  needsMakeup: boolean;
  makeupId: string;
  topic: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Makeup {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  originalLessonId: string;
  originalDate: string; // YYYY-MM-DD
  originalTime: string; // HH:MM
  reason: string;
  cancelledBy: MakeupCancelledBy;
  deadline: string; // YYYY-MM-DD
  newDate: string; // YYYY-MM-DD or ''
  newTime: string; // HH:MM or ''
  newLessonId: string;
  status: MakeupStatus;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Note {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  lessonId: string;
  date: string; // YYYY-MM-DD
  contentGiven: string;
  vocabulary: string;
  difficulties: string;
  homework: string;
  nextSteps: string;
  links: string[];
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payment {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  studentWhatsapp: string;
  billingMode: BillingMode;
  referenceMonth: string; // YYYY-MM
  amount: number;
  dueDate: string; // YYYY-MM-DD
  paidDate: string; // YYYY-MM-DD or ''
  method: PaymentMethod;
  status: PaymentStatus;
  notes: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LevelHistoryEntry {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  fromLevel: number;
  toLevel: number;
  date: string; // YYYY-MM-DD
  observation: string;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  dashed: boolean;
  partialUntil: string; // e.g. '14:00' for Quarta-feira de Cinzas
  type: 'nacional' | 'estadual' | 'municipal' | 'facultativo';
}

export interface RecessItem {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  name: string;
}

export interface LevelDefinition {
  number: number; // 1, 2, 3
  name: string;
  description: string;
}

export interface AppSettings {
  ownerId: string;
  holidays: HolidayItem[];
  recesses: RecessItem[];
  levels: LevelDefinition[];
  defaultHourlyRate: number;
  defaultMonthlyRate: number;
  defaultDuration: number;
  pixKey: string;
  sampleSeeded: boolean;
  updatedAt?: unknown;
}
