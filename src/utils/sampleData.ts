import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { addDaysISO, getFortalezaNowParts } from './dateFormat';

export async function seedSampleData(ownerId: string): Promise<void> {
  await deleteAllSampleData(ownerId);
  const now = getFortalezaNowParts();
  const today = now.dateISO;
  const monthKey = now.monthKey;
  const yesterday = addDaysISO(today, -1);
  const twoDaysAgo = addDaysISO(today, -2);
  const nextWeek = addDaysISO(today, 7);

  const sampleStudents = [
    {
      id: 'sample_stu_marina',
      type: 'aluno',
      name: 'Marina Costa',
      whatsapp: '85991234567',
      email: 'marina.costa@fintechbr.com',
      level: 3,
      goal: 'Apresentações para diretoria global e liderança de reuniões estratégicas.',
      startDate: '2026-08-10',
      billingMode: 'mensal',
      feeAmount: 840,
      dueDay: 10,
      defaultDays: ['seg', 'qua'],
      defaultStartTime: '19:00',
      defaultDuration: 60,
      defaultLink: 'https://meet.google.com/marina-exec',
      active: true,
    },
    {
      id: 'sample_stu_rafael',
      type: 'aluno',
      name: 'Rafael Mendes',
      whatsapp: '85998765432',
      email: 'rafael.mendes@logistica.io',
      level: 2,
      goal: 'Negociação com fornecedores internacionais e escrita de e-mails formais.',
      startDate: '2026-09-14',
      billingMode: 'mensal',
      feeAmount: 720,
      dueDay: 5,
      defaultDays: ['ter', 'qui'],
      defaultStartTime: '08:00',
      defaultDuration: 60,
      defaultLink: 'https://meet.google.com/rafael-corp',
      active: true,
    },
    {
      id: 'sample_stu_camila',
      type: 'aluno',
      name: 'Camila Andrade',
      whatsapp: '85994443322',
      email: 'camila.andrade@consult.com.br',
      level: 1,
      goal: 'Vocabulário corporativo básico, small talk e entrevistas em inglês.',
      startDate: '2027-01-11',
      billingMode: 'por_aula',
      feeAmount: 140,
      dueDay: 15,
      defaultDays: ['seg', 'qui'],
      defaultStartTime: '18:00',
      defaultDuration: 50,
      defaultLink: 'https://meet.google.com/camila-talk',
      active: true,
    },
    {
      id: 'sample_turma_atlas',
      type: 'turma',
      name: 'Turma In-Company Atlas',
      whatsapp: '85993332211',
      email: 'rh@atlasenergia.com.br',
      level: 2,
      goal: 'Comunicação técnica entre times de engenharia e operações.',
      startDate: '2026-10-05',
      billingMode: 'mensal',
      feeAmount: 1450,
      dueDay: 12,
      defaultDays: ['ter', 'qui'],
      defaultStartTime: '20:15',
      defaultDuration: 60,
      defaultLink: 'https://meet.google.com/turma-atlas',
      active: true,
    },
  ];

  // Step 1: Commit students first so Firestore security rules `exists()` checks pass for dependent documents
  try {
    const batch1 = writeBatch(db);
    for (const s of sampleStudents) {
      batch1.set(doc(db, 'students', s.id), {
        ownerId,
        type: s.type,
        name: s.name,
        whatsapp: s.whatsapp,
        email: s.email,
        level: s.level,
        goal: s.goal,
        startDate: s.startDate,
        billingMode: s.billingMode,
        feeAmount: s.feeAmount,
        dueDay: s.dueDay,
        defaultDays: s.defaultDays,
        defaultStartTime: s.defaultStartTime,
        defaultDuration: s.defaultDuration,
        defaultLink: s.defaultLink,
        active: s.active,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students');
  }

  // Step 2: Commit dependent collections in small batches (<= 4 docs per batch)
  // to stay well within Firestore's per-request security-rule lookup limit.
  const dependentWrites: Array<{ col: string; id: string; data: Record<string, unknown> }> = [
    {
      col: 'lessons',
      id: 'sample_les_today_1',
      data: {
        ownerId,
        studentId: 'sample_stu_rafael',
        studentName: 'Rafael Mendes',
        studentType: 'aluno',
        date: today,
        startTime: '08:00',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/rafael-corp',
        status: 'realizada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Negociação de prazos e SLA com parceiros',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_today_2',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        studentType: 'aluno',
        date: today,
        startTime: '19:00',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/marina-exec',
        status: 'agendada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Executive Storytelling & Q4 Board Deck',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_today_3',
      data: {
        ownerId,
        studentId: 'sample_turma_atlas',
        studentName: 'Turma In-Company Atlas',
        studentType: 'turma',
        date: today,
        startTime: '20:15',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/turma-atlas',
        status: 'agendada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Daily Stand-ups & Incident Post-Mortems',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_past_1',
      data: {
        ownerId,
        studentId: 'sample_stu_camila',
        studentName: 'Camila Andrade',
        studentType: 'aluno',
        date: yesterday,
        startTime: '18:00',
        durationMinutes: 50,
        meetingLink: 'https://meet.google.com/camila-talk',
        status: 'falta',
        needsMakeup: true,
        makeupId: 'sample_mak_1',
        topic: 'Business Introductions & Elevator Pitch',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_past_2',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        studentType: 'aluno',
        date: twoDaysAgo,
        startTime: '19:00',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/marina-exec',
        status: 'realizada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Handling Tough Q&A from Investors',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_2027_jan',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        studentType: 'aluno',
        date: '2027-01-11',
        startTime: '19:00',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/marina-exec',
        status: 'agendada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Planejamento Anual 2027 em Inglês',
        isSample: true,
      },
    },
    {
      col: 'lessons',
      id: 'sample_les_2027_mar',
      data: {
        ownerId,
        studentId: 'sample_turma_atlas',
        studentName: 'Turma In-Company Atlas',
        studentType: 'turma',
        date: '2027-03-24',
        startTime: '20:15',
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/turma-atlas',
        status: 'agendada',
        needsMakeup: false,
        makeupId: '',
        topic: 'Project Status Reviews & Roadmaps',
        isSample: true,
      },
    },
    {
      col: 'makeups',
      id: 'sample_mak_1',
      data: {
        ownerId,
        studentId: 'sample_stu_camila',
        studentName: 'Camila Andrade',
        originalLessonId: 'sample_les_past_1',
        originalDate: yesterday,
        originalTime: '18:00',
        reason: 'Viagem corporativa de última hora.',
        cancelledBy: 'aluno',
        deadline: addDaysISO(today, 21),
        newDate: '',
        newTime: '',
        newLessonId: '',
        status: 'pendente',
        isSample: true,
      },
    },
    {
      col: 'makeups',
      id: 'sample_mak_2',
      data: {
        ownerId,
        studentId: 'sample_stu_rafael',
        studentName: 'Rafael Mendes',
        originalLessonId: '',
        originalDate: twoDaysAgo,
        originalTime: '08:00',
        reason: 'Reunião urgente de diretoria.',
        cancelledBy: 'aluno',
        deadline: addDaysISO(today, 14),
        newDate: nextWeek,
        newTime: '14:00',
        newLessonId: '',
        status: 'agendada',
        isSample: true,
      },
    },
    {
      col: 'notes',
      id: 'sample_note_1',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        lessonId: 'sample_les_past_2',
        date: twoDaysAgo,
        contentGiven: 'Estruturação de respostas diplomáticas para perguntas críticas em reuniões de conselho.',
        vocabulary: 'to push back constructively, bottom line, trade-off, scalability, margin pressure',
        difficulties: 'Pronúncia de "hierarchy" e uso de condicionais mistas sob pressão.',
        homework: 'Gravar áudio de 2 minutos respondendo à objeção sobre CAC.',
        nextSteps: 'Simulação completa do deck do Q4 na próxima aula.',
        links: ['https://hbr.org/2023/executive-storytelling'],
        isSample: true,
      },
    },
    {
      col: 'notes',
      id: 'sample_note_2',
      data: {
        ownerId,
        studentId: 'sample_stu_rafael',
        studentName: 'Rafael Mendes',
        lessonId: 'sample_les_today_1',
        date: today,
        contentGiven: 'Negociação de SLA, cláusulas de entrega e follow-up por e-mail.',
        vocabulary: 'lead time, bottleneck, contingency plan, binding agreement, waiver',
        difficulties: 'Diferença entre "on time" e "in time" em contratos.',
        homework: 'Redigir 2 e-mails de cobrança diplomática para fornecedor.',
        nextSteps: 'Roleplay de ligação de renegociação de frete.',
        links: [],
        isSample: true,
      },
    },
    {
      col: 'payments',
      id: 'sample_pay_marina',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        studentWhatsapp: '85991234567',
        billingMode: 'mensal',
        referenceMonth: monthKey,
        amount: 840,
        dueDate: `${monthKey}-10`,
        paidDate: `${monthKey}-09`,
        method: 'pix',
        status: 'pago',
        notes: 'Mensalidade paga via Pix.',
        isSample: true,
      },
    },
    {
      col: 'payments',
      id: 'sample_pay_rafael',
      data: {
        ownerId,
        studentId: 'sample_stu_rafael',
        studentName: 'Rafael Mendes',
        studentWhatsapp: '85998765432',
        billingMode: 'mensal',
        referenceMonth: monthKey,
        amount: 720,
        dueDate: `${monthKey}-05`,
        paidDate: '',
        method: 'pix',
        status: 'atrasado',
        notes: 'Aguardando confirmação do financeiro.',
        isSample: true,
      },
    },
    {
      col: 'payments',
      id: 'sample_pay_atlas',
      data: {
        ownerId,
        studentId: 'sample_turma_atlas',
        studentName: 'Turma In-Company Atlas',
        studentWhatsapp: '85993332211',
        billingMode: 'mensal',
        referenceMonth: monthKey,
        amount: 1450,
        dueDate: `${monthKey}-12`,
        paidDate: '',
        method: 'transferencia',
        status: 'pendente',
        notes: 'Fatura mensal enviada ao RH.',
        isSample: true,
      },
    },
    {
      col: 'payments',
      id: 'sample_pay_camila',
      data: {
        ownerId,
        studentId: 'sample_stu_camila',
        studentName: 'Camila Andrade',
        studentWhatsapp: '85994443322',
        billingMode: 'por_aula',
        referenceMonth: monthKey,
        amount: 560,
        dueDate: `${monthKey}-15`,
        paidDate: `${monthKey}-14`,
        method: 'cartao',
        status: 'pago',
        notes: 'Pacote de 4 aulas avulsas.',
        isSample: true,
      },
    },
    {
      col: 'expenses',
      id: 'sample_exp_1',
      data: {
        ownerId,
        title: 'Assinatura Google Workspace + Meet',
        category: 'Plataforma',
        amount: 75,
        date: `${monthKey}-03`,
        notes: 'Plano mensal de videoconferência e gravação.',
        isSample: true,
      },
    },
    {
      col: 'expenses',
      id: 'sample_exp_2',
      data: {
        ownerId,
        title: 'Materiais Harvard Business Review',
        category: 'Didático',
        amount: 110,
        date: `${monthKey}-06`,
        notes: 'Estudos de caso para alunos nível Avançado.',
        isSample: true,
      },
    },
    {
      col: 'levelHistory',
      id: 'sample_lvl_1',
      data: {
        ownerId,
        studentId: 'sample_stu_marina',
        studentName: 'Marina Costa',
        fromLevel: 2,
        toLevel: 3,
        date: twoDaysAgo,
        observation: 'Promovida para o nível Avançado após excelente desempenho em apresentações executivas.',
        isSample: true,
      },
    },
  ];

  const CHUNK_SIZE = 4;
  for (let i = 0; i < dependentWrites.length; i += CHUNK_SIZE) {
    const chunk = dependentWrites.slice(i, i + CHUNK_SIZE);
    try {
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(doc(db, item.col, item.id), {
          ...item.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${chunk[0]?.col || 'sample_dependents'}`);
    }
  }
}

export async function deleteAllSampleData(ownerId: string): Promise<number> {
  const collections = [
    'lessons',
    'makeups',
    'notes',
    'payments',
    'expenses',
    'levelHistory',
    'students',
  ];

  let deletedCount = 0;

  for (const colName of collections) {
    try {
      const q = query(
        collection(db, colName),
        where('ownerId', '==', ownerId),
        where('isSample', '==', true)
      );
      const snap = await getDocs(q);
      if (snap.empty) continue;

      const batch = writeBatch(db);
      snap.docs.forEach((d) => {
        batch.delete(d.ref);
        deletedCount++;
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, colName);
    }
  }

  return deletedCount;
}
