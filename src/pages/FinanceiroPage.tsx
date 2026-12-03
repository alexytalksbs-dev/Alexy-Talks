import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit2,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { BillingMode, Expense, Payment, PaymentMethod, PaymentStatus } from '../types';
import { MONTHS_PT } from '../utils/calendar2027';
import {
  buildWhatsappBillingUrl,
  formatCurrencyBRL,
  formatDateBR,
  formatMonthYearBR,
  getFortalezaNowParts,
} from '../utils/dateFormat';
import { Modal } from '../components/Modal';

const METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  transferencia: 'Transferência',
  boleto: 'Boleto',
  dinheiro: 'Dinheiro',
};

const STATUS_LABELS: Record<PaymentStatus, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
};

export const FinanceiroPage: React.FC = () => {
  const {
    students,
    payments,
    expenses,
    settings,
    savePayment,
    deletePayment,
    saveExpense,
    deleteExpense,
    notify,
  } = useAlexy();

  const now = getFortalezaNowParts();
  const [selectedMonth, setSelectedMonth] = useState<string>(now.monthKey);
  const [activeTab, setActiveTab] = useState<'receitas' | 'despesas'>('receitas');
  const [chartYear, setChartYear] = useState<number>(now.year);

  // Payment Modal
  const [payOpen, setPayOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [pStudentId, setPStudentId] = useState('');
  const [pMonth, setPMonth] = useState(now.monthKey);
  const [pBillingMode, setPBillingMode] = useState<BillingMode>('mensal');
  const [pAmount, setPAmount] = useState<number>(settings.defaultMonthlyRate);
  const [pDueDate, setPDueDate] = useState(now.dateISO);
  const [pPaidDate, setPPaidDate] = useState('');
  const [pMethod, setPMethod] = useState<PaymentMethod>('pix');
  const [pStatus, setPStatus] = useState<PaymentStatus>('pendente');
  const [pNotes, setPNotes] = useState('');

  // Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [eTitle, setETitle] = useState('');
  const [eCategory, setECategory] = useState('Plataforma');
  const [eAmount, setEAmount] = useState<number>(0);
  const [eDate, setEDate] = useState(now.dateISO);
  const [eNotes, setENotes] = useState('');

  const monthPayments = useMemo(
    () =>
      payments
        .filter((p) => !selectedMonth || p.referenceMonth === selectedMonth)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [payments, selectedMonth]
  );

  const monthExpenses = useMemo(
    () =>
      expenses
        .filter((e) => !selectedMonth || e.date.startsWith(selectedMonth))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, selectedMonth]
  );

  const summary = useMemo(() => {
    const expected = monthPayments.reduce((acc, p) => acc + p.amount, 0);
    const received = monthPayments
      .filter((p) => p.status === 'pago')
      .reduce((acc, p) => acc + p.amount, 0);
    const overdue = monthPayments
      .filter((p) => p.status === 'atrasado')
      .reduce((acc, p) => acc + p.amount, 0);
    const totalExpenses = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
    const profit = received - totalExpenses;
    return { expected, received, overdue, totalExpenses, profit };
  }, [monthPayments, monthExpenses]);

  const chartSeries = useMemo(() => {
    const rows = Array.from({ length: 12 }, (_, idx) => {
      const mKey = `${chartYear}-${String(idx + 1).padStart(2, '0')}`;
      const mPays = payments.filter((p) => p.referenceMonth === mKey);
      const mExps = expenses.filter((e) => e.date.startsWith(mKey));
      const previsto = mPays.reduce((a, p) => a + p.amount, 0);
      const recebido = mPays.filter((p) => p.status === 'pago').reduce((a, p) => a + p.amount, 0);
      const despesa = mExps.reduce((a, e) => a + e.amount, 0);
      return {
        label: MONTHS_PT[idx].slice(0, 3),
        mKey,
        previsto,
        recebido,
        despesa,
      };
    });
    const maxVal = Math.max(100, ...rows.map((r) => Math.max(r.previsto, r.recebido, r.despesa)));
    return { rows, maxVal };
  }, [payments, expenses, chartYear]);

  const openNewPayment = () => {
    if (students.length === 0) {
      notify('Cadastre um aluno ou turma antes de lançar cobranças.', 'coral');
      return;
    }
    const first = students[0];
    setEditingPayment(null);
    setPStudentId(first.id);
    setPMonth(selectedMonth || now.monthKey);
    setPBillingMode(first.billingMode);
    setPAmount(first.feeAmount);
    setPDueDate(`${selectedMonth || now.monthKey}-${String(first.dueDay || 10).padStart(2, '0')}`);
    setPPaidDate('');
    setPMethod('pix');
    setPStatus('pendente');
    setPNotes('');
    setPayOpen(true);
  };

  const openEditPayment = (p: Payment) => {
    setEditingPayment(p);
    setPStudentId(p.studentId);
    setPMonth(p.referenceMonth);
    setPBillingMode(p.billingMode);
    setPAmount(p.amount);
    setPDueDate(p.dueDate);
    setPPaidDate(p.paidDate);
    setPMethod(p.method);
    setPStatus(p.status);
    setPNotes(p.notes);
    setPayOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === pStudentId);
    if (!stu) return;
    await savePayment(
      {
        studentId: stu.id,
        studentName: stu.name,
        studentWhatsapp: stu.whatsapp,
        billingMode: pBillingMode,
        referenceMonth: pMonth,
        amount: Number(pAmount) || 0,
        dueDate: pDueDate,
        paidDate: pStatus === 'pago' ? pPaidDate || now.dateISO : '',
        method: pMethod,
        status: pStatus,
        notes: pNotes,
        isSample: false,
      },
      editingPayment?.id
    );
    setPayOpen(false);
    notify(editingPayment ? 'Cobrança atualizada!' : 'Cobrança lançada!', 'success');
  };

  const quickMarkPaid = async (p: Payment) => {
    await savePayment(
      {
        studentId: p.studentId,
        studentName: p.studentName,
        studentWhatsapp: p.studentWhatsapp,
        billingMode: p.billingMode,
        referenceMonth: p.referenceMonth,
        amount: p.amount,
        dueDate: p.dueDate,
        paidDate: now.dateISO,
        method: p.method,
        status: 'pago',
        notes: p.notes,
        isSample: p.isSample,
      },
      p.id
    );
    notify(`Pagamento de ${p.studentName} confirmado!`, 'success');
  };

  const generateMonthlyCharges = async () => {
    const targetMonth = selectedMonth || now.monthKey;
    const activeStudents = students.filter((s) => s.active);
    let created = 0;

    for (const stu of activeStudents) {
      const exists = payments.some(
        (p) => p.studentId === stu.id && p.referenceMonth === targetMonth
      );
      if (exists) continue;
      const dueDayStr = String(Math.min(28, Math.max(1, stu.dueDay || 10))).padStart(2, '0');
      await savePayment({
        studentId: stu.id,
        studentName: stu.name,
        studentWhatsapp: stu.whatsapp,
        billingMode: stu.billingMode,
        referenceMonth: targetMonth,
        amount: stu.feeAmount,
        dueDate: `${targetMonth}-${dueDayStr}`,
        paidDate: '',
        method: 'pix',
        status: 'pendente',
        notes: `Mensalidade gerada automaticamente (${formatMonthYearBR(targetMonth)}).`,
        isSample: false,
      });
      created++;
    }

    notify(
      created > 0
        ? `${created} cobrança(s) gerada(s) para ${formatMonthYearBR(targetMonth)}.`
        : 'Todos os alunos ativos já possuem cobrança neste mês.',
      'gold'
    );
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveExpense(
      {
        title: eTitle,
        category: eCategory,
        amount: Number(eAmount) || 0,
        date: eDate,
        notes: eNotes,
        isSample: false,
      },
      editingExpense?.id
    );
    setExpOpen(false);
    notify(editingExpense ? 'Despesa atualizada!' : 'Despesa registrada!', 'success');
  };

  const exportCsv = () => {
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const headers = [
      'Tipo',
      'Referência',
      'Aluno/Descrição',
      'Modalidade/Categoria',
      'Valor (R$)',
      'Vencimento/Data',
      'Pagamento',
      'Forma',
      'Status',
      'Observações',
    ];

    const payRows = monthPayments.map((p) => [
      'Receita',
      p.referenceMonth,
      p.studentName,
      p.billingMode === 'mensal' ? 'Mensal' : 'Por aula',
      p.amount.toFixed(2).replace('.', ','),
      formatDateBR(p.dueDate),
      p.paidDate ? formatDateBR(p.paidDate) : '',
      METHOD_LABELS[p.method],
      STATUS_LABELS[p.status],
      p.notes,
    ]);

    const expRows = monthExpenses.map((e) => [
      'Despesa',
      e.date.slice(0, 7),
      e.title,
      e.category,
      (-e.amount).toFixed(2).replace('.', ','),
      formatDateBR(e.date),
      '',
      '',
      'Pago',
      e.notes,
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...payRows, ...expRows].map((row) => row.map(escape).join(';')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alexy-talks-financeiro-${selectedMonth || 'completo'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV financeiro exportado!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Financeiro</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            Receita prevista × recebida, despesas, lucro e cobrança rápida via WhatsApp
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-xs sm:text-sm text-white tabular-nums"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-white/20 text-xs sm:text-sm text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#F6C52A]" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={generateMonthlyCharges}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-[#F6C52A]/45 text-xs sm:text-sm text-[#F6C52A] hover:bg-[#F6C52A]/15 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            Gerar mês
          </button>
          <button
            type="button"
            onClick={
              activeTab === 'receitas'
                ? openNewPayment
                : () => {
                    setEditingExpense(null);
                    setETitle('');
                    setECategory('Plataforma');
                    setEAmount(0);
                    setEDate(now.dateISO);
                    setENotes('');
                    setExpOpen(true);
                  }
            }
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-xs sm:text-sm hover:brightness-105 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {activeTab === 'receitas' ? 'Nova cobrança' : 'Nova despesa'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#CBC5EB]">Receita prevista</p>
          <p className="text-xl sm:text-2xl font-bold text-white">
            {formatCurrencyBRL(summary.expected)}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#CBC5EB]">Receita recebida</p>
          <p className="text-xl sm:text-2xl font-bold text-[#F6C52A]">
            {formatCurrencyBRL(summary.received)}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#CBC5EB]">Despesas</p>
          <p className="text-xl sm:text-2xl font-bold text-[#F58A7A]">
            {formatCurrencyBRL(summary.totalExpenses)}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#CBC5EB]">Lucro líquido</p>
          <p
            className={`text-xl sm:text-2xl font-bold ${
              summary.profit >= 0 ? 'text-white' : 'text-[#F58A7A]'
            }`}
          >
            {formatCurrencyBRL(summary.profit)}
          </p>
        </div>
      </div>

      {/* Monthly Chart */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg text-[#F6C52A]">Comparativo Mensal ({chartYear})</h2>
            <p className="text-xs text-[#CBC5EB]">
              Previsto vs. Recebido vs. Despesas
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-[#CBC5EB]">
              <span className="w-3 h-3 rounded-sm bg-white/30 inline-block" />
              Previsto
            </span>
            <span className="flex items-center gap-1.5 text-[#F6C52A]">
              <span className="w-3 h-3 rounded-sm bg-[#F6C52A] inline-block" />
              Recebido
            </span>
            <span className="flex items-center gap-1.5 text-[#F58A7A]">
              <span className="w-3 h-3 rounded-sm bg-[#F58A7A] inline-block" />
              Despesas
            </span>
            <select
              value={chartYear}
              onChange={(e) => setChartYear(Number(e.target.value))}
              className="px-2.5 py-1 rounded-lg bg-[#100C53] border border-white/20 text-white tabular-nums"
            >
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[560px] h-48 flex items-end gap-3 pt-4">
            {chartSeries.rows.map((r) => {
              const hPrev = Math.round((r.previsto / chartSeries.maxVal) * 140);
              const hRec = Math.round((r.recebido / chartSeries.maxVal) * 140);
              const hExp = Math.round((r.despesa / chartSeries.maxVal) * 140);
              return (
                <button
                  key={r.mKey}
                  type="button"
                  onClick={() => setSelectedMonth(r.mKey)}
                  title={`${r.label}/${chartYear}: Previsto ${formatCurrencyBRL(
                    r.previsto
                  )} | Recebido ${formatCurrencyBRL(r.recebido)} | Despesas ${formatCurrencyBRL(
                    r.despesa
                  )}`}
                  className={`flex-1 flex flex-col items-center gap-2 group cursor-pointer rounded-xl p-1.5 transition ${
                    selectedMonth === r.mKey ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="w-full h-36 flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${Math.max(2, hPrev)}px` }}
                      className="w-2.5 rounded-t bg-white/30 transition-all"
                    />
                    <div
                      style={{ height: `${Math.max(2, hRec)}px` }}
                      className="w-2.5 rounded-t bg-[#F6C52A] transition-all"
                    />
                    <div
                      style={{ height: `${Math.max(2, hExp)}px` }}
                      className="w-2.5 rounded-t bg-[#F58A7A] transition-all"
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      selectedMonth === r.mKey ? 'text-[#F6C52A] font-bold' : 'text-[#CBC5EB]'
                    }`}
                  >
                    {r.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabs: Receitas / Despesas */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.07] border border-white/12">
        <button
          type="button"
          onClick={() => setActiveTab('receitas')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
            activeTab === 'receitas'
              ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
              : 'text-[#CBC5EB] hover:text-white'
          }`}
        >
          Pagamentos de Alunos ({monthPayments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('despesas')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
            activeTab === 'despesas'
              ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
              : 'text-[#CBC5EB] hover:text-white'
          }`}
        >
          Despesas ({monthExpenses.length})
        </button>
      </div>

      {activeTab === 'receitas' ? (
        monthPayments.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center space-y-3">
            <h3 className="text-xl text-white">Nenhum pagamento para este mês</h3>
            <p className="text-sm text-[#CBC5EB]">
              Clique em "Gerar mês" para criar cobranças dos alunos ativos ou adicione manualmente.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {monthPayments.map((p) => {
              const waUrl = buildWhatsappBillingUrl({
                whatsapp: p.studentWhatsapp,
                studentName: p.studentName,
                amount: p.amount,
                dueDate: p.dueDate,
                referenceMonth: p.referenceMonth,
                pixKey: settings.pixKey,
              });
              return (
                <div
                  key={p.id}
                  className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span
                        className={`font-semibold ${
                          p.status === 'pago'
                            ? 'text-[#F6C52A]'
                            : p.status === 'atrasado'
                            ? 'text-[#F58A7A]'
                            : 'text-white'
                        }`}
                      >
                        {STATUS_LABELS[p.status]}
                      </span>
                      <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                      <span className="text-[#CBC5EB]">
                        Venc. {formatDateBR(p.dueDate)}
                      </span>
                      <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                      <span className="text-[#CBC5EB]">
                        {p.billingMode === 'mensal' ? 'Mensal' : 'Por aula'} ({METHOD_LABELS[p.method]})
                      </span>
                      {p.isSample && (
                        <>
                          <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                          <span className="text-[#F6C52A]">Exemplo</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-baseline gap-3 flex-wrap">
                      <h3 className="text-lg sm:text-xl text-white">{p.studentName}</h3>
                      <span className="text-base font-bold text-[#F6C52A] tabular-nums">
                        {formatCurrencyBRL(p.amount)}
                      </span>
                    </div>
                    {p.notes && <p className="text-xs text-[#CBC5EB]">{p.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {p.status !== 'pago' && (
                      <button
                        type="button"
                        onClick={() => quickMarkPaid(p)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#F6C52A] text-[#100C53] text-xs font-semibold hover:brightness-105 cursor-pointer"
                      >
                        Marcar pago
                      </button>
                    )}

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-[#F6C52A]/45 text-[#F6C52A] hover:bg-[#F6C52A]/15 text-xs font-medium whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Lembrete WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => openEditPayment(p)}
                      aria-label="Editar pagamento"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/15 cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePayment(p.id)}
                      aria-label="Excluir pagamento"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F58A7A] hover:bg-[#F58A7A]/20 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : monthExpenses.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-2">
          <h3 className="text-xl text-white">Nenhuma despesa registrada neste mês</h3>
          <p className="text-sm text-[#CBC5EB]">
            Adicione custos como plataformas, materiais ou impostos para calcular seu lucro real.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {monthExpenses.map((e) => (
            <div
              key={e.id}
              className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-xs text-[#CBC5EB] tabular-nums">
                  {formatDateBR(e.date)} · {e.category}
                  {e.isSample && ' · Exemplo'}
                </p>
                <div className="flex items-baseline gap-3">
                  <h3 className="text-lg text-white">{e.title}</h3>
                  <span className="text-base font-bold text-[#F58A7A] tabular-nums">
                    {formatCurrencyBRL(e.amount)}
                  </span>
                </div>
                {e.notes && <p className="text-xs text-[#CBC5EB]">{e.notes}</p>}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpense(e);
                    setETitle(e.title);
                    setECategory(e.category);
                    setEAmount(e.amount);
                    setEDate(e.date);
                    setENotes(e.notes);
                    setExpOpen(true);
                  }}
                  aria-label="Editar despesa"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/15 cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteExpense(e.id)}
                  aria-label="Excluir despesa"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F58A7A] hover:bg-[#F58A7A]/20 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Payment Modal */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={editingPayment ? 'Editar Cobrança' : 'Nova Cobrança'}
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Aluno ou turma *</label>
            <select
              value={pStudentId}
              onChange={(e) => {
                const id = e.target.value;
                setPStudentId(id);
                const found = students.find((s) => s.id === id);
                if (found && !editingPayment) {
                  setPBillingMode(found.billingMode);
                  setPAmount(found.feeAmount);
                }
              }}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Mês de referência</label>
              <input
                type="month"
                required
                value={pMonth}
                onChange={(e) => setPMonth(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Modalidade</label>
              <select
                value={pBillingMode}
                onChange={(e) => setPBillingMode(e.target.value as BillingMode)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                <option value="mensal">Mensal</option>
                <option value="por_aula">Por aula</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Valor (R$)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={pAmount}
                onChange={(e) => setPAmount(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Vencimento</label>
              <input
                type="date"
                required
                value={pDueDate}
                onChange={(e) => setPDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Forma de pagamento</label>
              <select
                value={pMethod}
                onChange={(e) => setPMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                {Object.entries(METHOD_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Status</label>
              <select
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as PaymentStatus)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pStatus === 'pago' && (
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Data do pagamento</label>
              <input
                type="date"
                value={pPaidDate || now.dateISO}
                onChange={(e) => setPPaidDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Observações</label>
            <input
              type="text"
              maxLength={300}
              value={pNotes}
              onChange={(e) => setPNotes(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPayOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Salvar
            </button>
          </div>
        </form>
      </Modal>

      {/* Expense Modal */}
      <Modal
        open={expOpen}
        onClose={() => setExpOpen(false)}
        title={editingExpense ? 'Editar Despesa' : 'Nova Despesa'}
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Descrição *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={eTitle}
              onChange={(e) => setETitle(eTitle ? e.target.value : e.target.value)}
              placeholder="Ex: Internet, Google Workspace, Livros..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Categoria</label>
              <input
                type="text"
                required
                maxLength={60}
                value={eCategory}
                onChange={(e) => setECategory(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Valor (R$)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={eAmount}
                onChange={(e) => setEAmount(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Data</label>
              <input
                type="date"
                required
                value={eDate}
                onChange={(e) => setEDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Observações</label>
            <input
              type="text"
              maxLength={300}
              value={eNotes}
              onChange={(e) => setENotes(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setExpOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Salvar despesa
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
