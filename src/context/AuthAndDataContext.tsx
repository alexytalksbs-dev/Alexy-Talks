import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAllowedOwnerEmail,
  OperationType,
  OWNER_EMAIL,
  testConnection,
} from '../lib/firebase';
import {
  AppSettings,
  Expense,
  Lesson,
  LessonStatus,
  LevelHistoryEntry,
  Makeup,
  MakeupCancelledBy,
  Note,
  Payment,
  Student,
} from '../types';
import {
  DEFAULT_2027_HOLIDAYS,
  DEFAULT_2027_RECESSES,
  DEFAULT_LEVELS,
} from '../utils/calendar2027';
import { addDaysISO, getFortalezaNowParts } from '../utils/dateFormat';
import { deleteAllSampleData, seedSampleData } from '../utils/sampleData';
import { CUSTOM_LOGO_STORAGE_KEY } from '../components/AlexyLogo';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'gold' | 'coral' | 'success';
}

interface AuthAndDataContextValue {
  user: User | null;
  authReady: boolean;
  isAuthorized: boolean;
  dataLoading: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  switchGoogleAccount: () => Promise<void>;
  logout: () => Promise<void>;

  students: Student[];
  lessons: Lesson[];
  makeups: Makeup[];
  notes: Note[];
  payments: Payment[];
  expenses: Expense[];
  levelHistory: LevelHistoryEntry[];
  settings: AppSettings;
  hasSampleData: boolean;

  customLogoUrl: string | null;
  setCustomLogoUrl: (url: string | null) => void;

  toasts: ToastMessage[];
  notify: (text: string, tone?: 'gold' | 'coral' | 'success') => void;

  // CRUD methods
  saveStudent: (data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteStudent: (id: string) => Promise<void>;

  saveLesson: (data: Omit<Lesson, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  updateLessonStatus: (lesson: Lesson, status: LessonStatus, options?: { createMakeup?: boolean; reason?: string; cancelledBy?: MakeupCancelledBy }) => Promise<void>;
  deleteLesson: (id: string) => Promise<void>;

  saveMakeup: (data: Omit<Makeup, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  scheduleMakeupWithLesson: (makeup: Makeup, newDate: string, newTime: string, durationMinutes: number, meetingLink: string) => Promise<void>;
  deleteMakeup: (id: string) => Promise<void>;

  saveNote: (data: Omit<Note, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteNote: (id: string) => Promise<void>;

  savePayment: (data: Omit<Payment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deletePayment: (id: string) => Promise<void>;

  saveExpense: (data: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteExpense: (id: string) => Promise<void>;

  promoteStudentLevel: (student: Student, toLevel: number, observation: string) => Promise<void>;
  saveSettings: (next: Omit<AppSettings, 'ownerId' | 'updatedAt'>) => Promise<void>;

  clearSampleData: () => Promise<void>;
  reloadSampleData: () => Promise<void>;
}

const AuthAndDataContext = createContext<AuthAndDataContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const AuthAndDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  const [students, setStudents] = useState<Student[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [makeups, setMakeups] = useState<Makeup[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [levelHistory, setLevelHistory] = useState<LevelHistoryEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    ownerId: '',
    holidays: DEFAULT_2027_HOLIDAYS,
    recesses: DEFAULT_2027_RECESSES,
    levels: DEFAULT_LEVELS,
    defaultHourlyRate: 140,
    defaultMonthlyRate: 780,
    defaultDuration: 60,
    pixKey: OWNER_EMAIL,
    sampleSeeded: false,
  });

  const [customLogoUrl, setCustomLogoUrlState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOM_LOGO_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (text: string, tone: 'gold' | 'coral' | 'success' = 'gold') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const setCustomLogoUrl = (url: string | null) => {
    setCustomLogoUrlState(url);
    try {
      if (url) localStorage.setItem(CUSTOM_LOGO_STORAGE_KEY, url);
      else localStorage.removeItem(CUSTOM_LOGO_STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  };

  const isAuthorized = Boolean(
    user &&
      user.emailVerified &&
      isAllowedOwnerEmail(user.email)
  );

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setStudents([]);
        setLessons([]);
        setMakeups([]);
        setNotes([]);
        setPayments([]);
        setExpenses([]);
        setLevelHistory([]);
        setDataLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Bootstrap settings and sample data once on first login
  useEffect(() => {
    if (!authReady || !user || !isAuthorized) {
      return;
    }

    let active = true;
    const uid = user.uid;

    async function initWorkspace() {
      setDataLoading(true);
      try {
        const settingsRef = doc(db, 'settings', uid);
        let snap;
        try {
          snap = await getDoc(settingsRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `settings/${uid}`);
        }

        if (!snap.exists()) {
          try {
            await setDoc(settingsRef, {
              ownerId: uid,
              holidays: DEFAULT_2027_HOLIDAYS,
              recesses: DEFAULT_2027_RECESSES,
              levels: DEFAULT_LEVELS,
              defaultHourlyRate: 140,
              defaultMonthlyRate: 780,
              defaultDuration: 60,
              pixKey: user?.email || OWNER_EMAIL,
              sampleSeeded: true,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `settings/${uid}`);
          }
          await seedSampleData(uid);
        } else if (snap.data()?.sampleSeeded === true) {
          // Recover cleanly if initial sample seeding was interrupted before dependent docs finished
          const lessonsSnap = await getDocs(
            query(collection(db, 'lessons'), where('ownerId', '==', uid), limit(1))
          );
          if (lessonsSnap.empty) {
            await seedSampleData(uid);
          }
        }
      } finally {
        if (active) setDataLoading(false);
      }
    }

    initWorkspace();

    const qStudents = query(collection(db, 'students'), where('ownerId', '==', uid));
    const qLessons = query(collection(db, 'lessons'), where('ownerId', '==', uid));
    const qMakeups = query(collection(db, 'makeups'), where('ownerId', '==', uid));
    const qNotes = query(collection(db, 'notes'), where('ownerId', '==', uid));
    const qPayments = query(collection(db, 'payments'), where('ownerId', '==', uid));
    const qExpenses = query(collection(db, 'expenses'), where('ownerId', '==', uid));
    const qLevels = query(collection(db, 'levelHistory'), where('ownerId', '==', uid));

    const unsubs = [
      onSnapshot(
        doc(db, 'settings', uid),
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as AppSettings;
            setSettings({
              ownerId: data.ownerId,
              holidays: data.holidays?.length ? data.holidays : DEFAULT_2027_HOLIDAYS,
              recesses: data.recesses || DEFAULT_2027_RECESSES,
              levels: data.levels?.length === 3 ? data.levels : DEFAULT_LEVELS,
              defaultHourlyRate: data.defaultHourlyRate ?? 140,
              defaultMonthlyRate: data.defaultMonthlyRate ?? 780,
              defaultDuration: data.defaultDuration ?? 60,
              pixKey: data.pixKey ?? OWNER_EMAIL,
              sampleSeeded: Boolean(data.sampleSeeded),
              updatedAt: data.updatedAt,
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `settings/${uid}`)
      ),
      onSnapshot(
        qStudents,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Student));
          list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
          setStudents(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students')
      ),
      onSnapshot(
        qLessons,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Lesson));
          list.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
          setLessons(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'lessons')
      ),
      onSnapshot(
        qMakeups,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Makeup));
          list.sort((a, b) => a.deadline.localeCompare(b.deadline));
          setMakeups(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'makeups')
      ),
      onSnapshot(
        qNotes,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Note));
          list.sort((a, b) => b.date.localeCompare(a.date));
          setNotes(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notes')
      ),
      onSnapshot(
        qPayments,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Payment));
          list.sort((a, b) => b.dueDate.localeCompare(a.dueDate));
          setPayments(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
      ),
      onSnapshot(
        qExpenses,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Expense));
          list.sort((a, b) => b.date.localeCompare(a.date));
          setExpenses(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'expenses')
      ),
      onSnapshot(
        qLevels,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as LevelHistoryEntry));
          list.sort((a, b) => b.date.localeCompare(a.date));
          setLevelHistory(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'levelHistory')
      ),
    ];

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, isAuthorized]);

  const formatAuthError = (error: unknown): string | null => {
    const msg = error instanceof Error ? error.message : 'Erro ao entrar com Google.';
    if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
      return null;
    }
    if (msg.includes('popup-blocked')) {
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    }
    if (msg.includes('unauthorized-domain')) {
      return 'Domínio ainda não autorizado no Firebase Authentication. Adicione este domínio em Authorized domains.';
    }
    return msg;
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const friendly = formatAuthError(error);
      if (friendly) setAuthError(friendly);
    }
  };

  const switchGoogleAccount = async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      const friendly = formatAuthError(error);
      if (friendly) setAuthError(friendly);
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const requireUid = () => {
    if (!user || !isAuthorized) {
      throw new Error('Usuário não autorizado.');
    }
    return user.uid;
  };

  const saveStudent = async (
    data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('stu');
    const payload = {
      type: data.type,
      name: data.name.trim().slice(0, 120),
      whatsapp: data.whatsapp.trim().slice(0, 30),
      email: data.email.trim().slice(0, 120),
      level: Math.min(3, Math.max(1, Math.round(data.level))),
      goal: data.goal.trim().slice(0, 300),
      startDate: data.startDate,
      billingMode: data.billingMode,
      feeAmount: Math.max(0, Number(data.feeAmount) || 0),
      dueDay: Math.min(31, Math.max(1, Math.round(data.dueDay || 10))),
      defaultDays: data.defaultDays.slice(0, 7),
      defaultStartTime: (data.defaultStartTime || '').slice(0, 5),
      defaultDuration: Math.min(240, Math.max(15, Math.round(data.defaultDuration || 60))),
      defaultLink: data.defaultLink.trim().slice(0, 500),
      active: Boolean(data.active),
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'students', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'students', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `students/${id}`);
    }
  };

  const deleteStudent = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'students', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
    }
  };

  const saveLesson = async (
    data: Omit<Lesson, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('les');
    const payload = {
      studentId: data.studentId,
      studentName: data.studentName.trim().slice(0, 120),
      studentType: data.studentType,
      date: data.date,
      startTime: data.startTime,
      durationMinutes: Math.min(240, Math.max(15, Math.round(data.durationMinutes || 60))),
      meetingLink: data.meetingLink.trim().slice(0, 500),
      status: data.status,
      needsMakeup: Boolean(data.needsMakeup),
      makeupId: (data.makeupId || '').slice(0, 128),
      topic: data.topic.trim().slice(0, 200),
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'lessons', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'lessons', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `lessons/${id}`);
    }
  };

  const saveMakeup = async (
    data: Omit<Makeup, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('mak');
    const payload = {
      studentId: data.studentId,
      studentName: data.studentName.trim().slice(0, 120),
      originalLessonId: (data.originalLessonId || '').slice(0, 128),
      originalDate: data.originalDate,
      originalTime: data.originalTime,
      reason: data.reason.trim().slice(0, 300),
      cancelledBy: data.cancelledBy,
      deadline: data.deadline,
      newDate: (data.newDate || '').slice(0, 10),
      newTime: (data.newTime || '').slice(0, 5),
      newLessonId: (data.newLessonId || '').slice(0, 128),
      status: data.status,
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'makeups', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'makeups', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `makeups/${id}`);
    }
  };

  const updateLessonStatus = async (
    lesson: Lesson,
    status: LessonStatus,
    options?: { createMakeup?: boolean; reason?: string; cancelledBy?: MakeupCancelledBy }
  ) => {
    const uid = requireUid();
    const shouldCreateMakeup = Boolean(options?.createMakeup) && !lesson.makeupId;
    const makeupId = shouldCreateMakeup ? makeId('mak') : lesson.makeupId || '';

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'lessons', lesson.id), {
        status,
        needsMakeup: shouldCreateMakeup || lesson.needsMakeup,
        makeupId,
        updatedAt: serverTimestamp(),
      });

      if (shouldCreateMakeup) {
        batch.set(doc(db, 'makeups', makeupId), {
          ownerId: uid,
          studentId: lesson.studentId,
          studentName: lesson.studentName,
          originalLessonId: lesson.id,
          originalDate: lesson.date,
          originalTime: lesson.startTime,
          reason: (options?.reason || 'Aula marcada para reposição pela agenda.').slice(0, 300),
          cancelledBy: options?.cancelledBy || (status === 'falta' ? 'aluno' : 'professor'),
          deadline: addDaysISO(lesson.date, 30),
          newDate: '',
          newTime: '',
          newLessonId: '',
          status: 'pendente',
          isSample: lesson.isSample,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      if (shouldCreateMakeup) {
        notify('Pendência de reposição criada automaticamente!', 'gold');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `lessons/${lesson.id}`);
    }
  };

  const scheduleMakeupWithLesson = async (
    makeup: Makeup,
    newDate: string,
    newTime: string,
    durationMinutes: number,
    meetingLink: string
  ) => {
    const uid = requireUid();
    const newLessonId = makeup.newLessonId || makeId('les');
    const student = students.find((s) => s.id === makeup.studentId);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'lessons', newLessonId), {
        ownerId: uid,
        studentId: makeup.studentId,
        studentName: makeup.studentName,
        studentType: student?.type || 'aluno',
        date: newDate,
        startTime: newTime,
        durationMinutes: Math.min(240, Math.max(15, Math.round(durationMinutes || 60))),
        meetingLink: (meetingLink || student?.defaultLink || '').slice(0, 500),
        status: 'agendada',
        needsMakeup: false,
        makeupId: makeup.id,
        topic: `Reposição da aula de ${makeup.originalDate.split('-').reverse().join('/')}`.slice(0, 200),
        isSample: makeup.isSample,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'makeups', makeup.id), {
        newDate,
        newTime,
        newLessonId,
        status: 'agendada',
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      notify('Reposição agendada e adicionada à Agenda!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `makeups/${makeup.id}`);
    }
  };

  const deleteMakeup = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'makeups', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `makeups/${id}`);
    }
  };

  const deleteLesson = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'lessons', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `lessons/${id}`);
    }
  };

  const saveNote = async (
    data: Omit<Note, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('not');
    const payload = {
      studentId: data.studentId,
      studentName: data.studentName.trim().slice(0, 120),
      lessonId: (data.lessonId || '').slice(0, 128),
      date: data.date,
      contentGiven: data.contentGiven.trim().slice(0, 2000),
      vocabulary: data.vocabulary.trim().slice(0, 1500),
      difficulties: data.difficulties.trim().slice(0, 1500),
      homework: data.homework.trim().slice(0, 1500),
      nextSteps: data.nextSteps.trim().slice(0, 1500),
      links: data.links.map((l) => l.trim().slice(0, 500)).filter(Boolean).slice(0, 10),
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'notes', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'notes', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `notes/${id}`);
    }
  };

  const deleteNote = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
    }
  };

  const savePayment = async (
    data: Omit<Payment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('pay');
    const payload = {
      studentId: data.studentId,
      studentName: data.studentName.trim().slice(0, 120),
      studentWhatsapp: data.studentWhatsapp.trim().slice(0, 30),
      billingMode: data.billingMode,
      referenceMonth: data.referenceMonth,
      amount: Math.max(0, Number(data.amount) || 0),
      dueDate: data.dueDate,
      paidDate: (data.paidDate || '').slice(0, 10),
      method: data.method,
      status: data.status,
      notes: data.notes.trim().slice(0, 300),
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'payments', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'payments', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `payments/${id}`);
    }
  };

  const deletePayment = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'payments', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `payments/${id}`);
    }
  };

  const saveExpense = async (
    data: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<string> => {
    const uid = requireUid();
    const id = existingId || makeId('exp');
    const payload = {
      title: data.title.trim().slice(0, 120),
      category: data.category.trim().slice(0, 60) || 'Geral',
      amount: Math.max(0, Number(data.amount) || 0),
      date: data.date,
      notes: data.notes.trim().slice(0, 300),
      isSample: Boolean(data.isSample),
    };

    try {
      if (existingId) {
        await updateDoc(doc(db, 'expenses', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'expenses', id), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `expenses/${id}`);
    }
  };

  const deleteExpense = async (id: string) => {
    requireUid();
    try {
      await deleteDoc(doc(db, 'expenses', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `expenses/${id}`);
    }
  };

  const promoteStudentLevel = async (student: Student, toLevel: number, observation: string) => {
    const uid = requireUid();
    const clampedLevel = Math.min(3, Math.max(1, Math.round(toLevel)));
    const histId = makeId('lvl');
    const today = getFortalezaNowParts().dateISO;

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'students', student.id), {
        level: clampedLevel,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'levelHistory', histId), {
        ownerId: uid,
        studentId: student.id,
        studentName: student.name,
        fromLevel: student.level,
        toLevel: clampedLevel,
        date: today,
        observation: observation.trim().slice(0, 500),
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      notify(`Nível de ${student.name} atualizado para Nível ${clampedLevel}!`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${student.id}`);
    }
  };

  const saveSettings = async (next: Omit<AppSettings, 'ownerId' | 'updatedAt'>) => {
    const uid = requireUid();
    try {
      await updateDoc(doc(db, 'settings', uid), {
        holidays: next.holidays.slice(0, 60),
        recesses: next.recesses.slice(0, 20),
        levels: next.levels.slice(0, 3),
        defaultHourlyRate: Math.max(0, Number(next.defaultHourlyRate) || 0),
        defaultMonthlyRate: Math.max(0, Number(next.defaultMonthlyRate) || 0),
        defaultDuration: Math.min(240, Math.max(15, Math.round(next.defaultDuration || 60))),
        pixKey: next.pixKey.trim().slice(0, 150),
        sampleSeeded: Boolean(next.sampleSeeded),
        updatedAt: serverTimestamp(),
      });
      notify('Configurações salvas com sucesso!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `settings/${uid}`);
    }
  };

  const clearSampleData = async () => {
    const uid = requireUid();
    const count = await deleteAllSampleData(uid);
    try {
      await updateDoc(doc(db, 'settings', uid), {
        sampleSeeded: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `settings/${uid}`);
    }
    notify(
      count > 0
        ? `${count} registros de exemplo foram apagados.`
        : 'Não havia dados de exemplo para apagar.',
      'success'
    );
  };

  const reloadSampleData = async () => {
    const uid = requireUid();
    await seedSampleData(uid);
    try {
      await updateDoc(doc(db, 'settings', uid), {
        sampleSeeded: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `settings/${uid}`);
    }
    notify('Dados de exemplo carregados para demonstração.', 'gold');
  };

  const hasSampleData = useMemo(
    () =>
      students.some((s) => s.isSample) ||
      lessons.some((l) => l.isSample) ||
      makeups.some((m) => m.isSample) ||
      notes.some((n) => n.isSample) ||
      payments.some((p) => p.isSample) ||
      expenses.some((e) => e.isSample) ||
      levelHistory.some((h) => h.isSample),
    [students, lessons, makeups, notes, payments, expenses, levelHistory]
  );

  return (
    <AuthAndDataContext.Provider
      value={{
        user,
        authReady,
        isAuthorized,
        dataLoading,
        authError,
        loginWithGoogle,
        switchGoogleAccount,
        logout,
        students,
        lessons,
        makeups,
        notes,
        payments,
        expenses,
        levelHistory,
        settings,
        hasSampleData,
        customLogoUrl,
        setCustomLogoUrl,
        toasts,
        notify,
        saveStudent,
        deleteStudent,
        saveLesson,
        updateLessonStatus,
        deleteLesson,
        saveMakeup,
        scheduleMakeupWithLesson,
        deleteMakeup,
        saveNote,
        deleteNote,
        savePayment,
        deletePayment,
        saveExpense,
        deleteExpense,
        promoteStudentLevel,
        saveSettings,
        clearSampleData,
        reloadSampleData,
      }}
    >
      {children}
    </AuthAndDataContext.Provider>
  );
};

export function useAlexy() {
  const ctx = useContext(AuthAndDataContext);
  if (!ctx) throw new Error('useAlexy must be used inside AuthAndDataProvider');
  return ctx;
}
