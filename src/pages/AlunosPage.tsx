import React, { useMemo, useState } from 'react';
import { Edit2, Mail, MessageCircle, Plus, Search, Trash2, Users } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { BillingMode, Student, StudentType, WeekdayKey } from '../types';
import {
  formatCurrencyBRL,
  formatDateBR,
  getFortalezaNowParts,
  sanitizeWhatsappNumber,
  WEEKDAY_SHORT,
} from '../utils/dateFormat';
import { Modal } from '../components/Modal';

const CLASS_WEEKDAYS: WeekdayKey[] = ['seg', 'ter', 'qua', 'qui', 'sex'];

export const AlunosPage: React.FC = () => {
  const {
    students,
    lessons,
    notes,
    payments,
    levelHistory,
    settings,
    saveStudent,
    deleteStudent,
    notify,
  } = useAlexy();

  const [filterType, setFilterType] = useState<'todos' | 'aluno' | 'turma'>('todos');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);

  // Form state
  const [type, setType] = useState<StudentType>('aluno');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [level, setLevel] = useState<number>(1);
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState(getFortalezaNowParts().dateISO);
  const [billingMode, setBillingMode] = useState<BillingMode>('mensal');
  const [feeAmount, setFeeAmount] = useState<number>(settings.defaultMonthlyRate);
  const [dueDay, setDueDay] = useState<number>(10);
  const [defaultDays, setDefaultDays] = useState<WeekdayKey[]>(['seg', 'qua']);
  const [defaultStartTime, setDefaultStartTime] = useState('19:00');
  const [defaultDuration, setDefaultDuration] = useState<number>(settings.defaultDuration);
  const [defaultLink, setDefaultLink] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filterType !== 'todos' && s.type !== filterType) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.goal.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [students, filterType, search]);

  const levelLabel = (lvl: number) =>
    settings.levels.find((l) => l.number === lvl)?.name || `Nível ${lvl}`;

  const openNew = () => {
    setEditingStudent(null);
    setType('aluno');
    setName('');
    setWhatsapp('');
    setEmail('');
    setLevel(1);
    setGoal('');
    setStartDate(getFortalezaNowParts().dateISO);
    setBillingMode('mensal');
    setFeeAmount(settings.defaultMonthlyRate);
    setDueDay(10);
    setDefaultDays(['seg', 'qua']);
    setDefaultStartTime('19:00');
    setDefaultDuration(settings.defaultDuration);
    setDefaultLink('');
    setActive(true);
    setFormOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditingStudent(s);
    setType(s.type);
    setName(s.name);
    setWhatsapp(s.whatsapp);
    setEmail(s.email);
    setLevel(s.level);
    setGoal(s.goal);
    setStartDate(s.startDate);
    setBillingMode(s.billingMode);
    setFeeAmount(s.feeAmount);
    setDueDay(s.dueDay);
    setDefaultDays(s.defaultDays);
    setDefaultStartTime(s.defaultStartTime || '19:00');
    setDefaultDuration(s.defaultDuration || 60);
    setDefaultLink(s.defaultLink);
    setActive(s.active);
    setFormOpen(true);
  };

  const toggleDay = (d: WeekdayKey) => {
    setDefaultDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saveStudent(
        {
          type,
          name,
          whatsapp,
          email,
          level,
          goal,
          startDate,
          billingMode,
          feeAmount: Number(feeAmount) || 0,
          dueDay: Number(dueDay) || 10,
          defaultDays,
          defaultStartTime,
          defaultDuration: Number(defaultDuration) || 60,
          defaultLink,
          active,
          isSample: false,
        },
        editingStudent?.id
      );
      setFormOpen(false);
      notify(editingStudent ? 'Cadastro atualizado!' : 'Aluno/turma cadastrado!', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Student) => {
    await deleteStudent(s.id);
    if (detailStudent?.id === s.id) setDetailStudent(null);
    notify(`${s.name} removido.`, 'gold');
  };

  const detailData = useMemo(() => {
    if (!detailStudent) return null;
    const stuLessons = lessons.filter((l) => l.studentId === detailStudent.id);
    const stuNotes = notes.filter((n) => n.studentId === detailStudent.id);
    const stuPayments = payments.filter((p) => p.studentId === detailStudent.id);
    const stuLevels = levelHistory.filter((h) => h.studentId === detailStudent.id);
    return { stuLessons, stuNotes, stuPayments, stuLevels };
  }, [detailStudent, lessons, notes, payments, levelHistory]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Alunos e Turmas</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            {students.length} {students.length === 1 ? 'cadastro' : 'cadastros'} · Business English
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 transition cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Novo aluno ou turma
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.07] border border-white/12 self-start">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'aluno', label: 'Alunos' },
              { id: 'turma', label: 'Turmas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
                  : 'text-[#CBC5EB] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#CBC5EB] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, objetivo ou e-mail..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-[#CBC5EB]/60 focus:outline-none focus:border-[#F6C52A]"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <Users className="w-10 h-10 text-[#F6C52A]/70 mx-auto" />
          <h2 className="text-xl text-white">Nenhum aluno ou turma encontrado</h2>
          <p className="text-sm text-[#CBC5EB] max-w-md mx-auto">
            Adicione seu primeiro aluno individual ou turma corporativa para começar a organizar aulas, anotações e cobranças.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
          >
            Cadastrar agora
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const waUrl = s.whatsapp
              ? `https://wa.me/${sanitizeWhatsappNumber(s.whatsapp)}`
              : null;
            return (
              <div
                key={s.id}
                onClick={() => setDetailStudent(s)}
                className="glass-card rounded-2xl p-5 space-y-4 hover:border-[#F6C52A]/50 transition cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#CBC5EB]">
                        {s.type === 'turma' ? 'Turma' : 'Aluno individual'}
                        <span aria-hidden="true"> · </span>
                        {levelLabel(s.level)}
                        {!s.active && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#F58A7A]">Inativo</span>
                          </>
                        )}
                      </p>
                      <h3 className="text-xl text-white truncate mt-0.5">{s.name}</h3>
                    </div>
                    {s.isSample && (
                      <span className="text-[11px] font-medium text-[#F6C52A] shrink-0">
                        Exemplo
                      </span>
                    )}
                  </div>

                  {s.goal && (
                    <p className="text-xs text-[#CBC5EB] line-clamp-2 leading-relaxed">
                      {s.goal}
                    </p>
                  )}

                  <div className="text-xs text-[#CBC5EB] space-y-1 pt-1 tabular-nums">
                    <p>
                      Início: <span className="text-white">{formatDateBR(s.startDate)}</span>
                      <span aria-hidden="true"> · </span>
                      {s.billingMode === 'mensal' ? 'Mensal' : 'Por aula'}:{' '}
                      <span className="text-[#F6C52A] font-semibold">
                        {formatCurrencyBRL(s.feeAmount)}
                      </span>
                    </p>
                    {s.defaultDays.length > 0 && (
                      <p>
                        Horário:{' '}
                        <span className="text-white">
                          {s.defaultDays.map((d) => WEEKDAY_SHORT[d]).join(', ')} às{' '}
                          {s.defaultStartTime || '—'}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className="pt-3 border-t border-white/10 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`WhatsApp de ${s.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F6C52A] hover:bg-[#F6C52A]/20 transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                    {s.email && (
                      <a
                        href={`mailto:${s.email}`}
                        aria-label={`E-mail de ${s.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#CBC5EB] hover:text-white transition"
                      >
                        <Mail className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      aria-label={`Editar ${s.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/15 transition cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      aria-label={`Excluir ${s.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F58A7A] hover:bg-[#F58A7A]/20 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? 'Editar Aluno ou Turma' : 'Novo Aluno ou Turma'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white/[0.06] border border-white/12">
            {(['aluno', 'turma'] as StudentType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition cursor-pointer ${
                  type === t
                    ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
                    : 'text-[#CBC5EB] hover:text-white'
                }`}
              >
                {t === 'aluno' ? 'Aluno individual' : 'Turma / In-Company'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs text-[#CBC5EB]">Nome completo ou nome da turma *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Marina Costa ou Turma Diretoria"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">WhatsApp</label>
              <input
                type="tel"
                maxLength={30}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="(85) 99999-9999"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">E-mail</label>
              <input
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aluno@empresa.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Nível (3 níveis)</label>
              <select
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                {settings.levels.map((lvl) => (
                  <option key={lvl.number} value={lvl.number}>
                    {lvl.number} — {lvl.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Data de início</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs text-[#CBC5EB]">Objetivo em Business English</label>
              <textarea
                rows={2}
                maxLength={300}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Ex: Reuniões internacionais, apresentações para diretoria, negociação..."
                className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Cobrança</label>
              <select
                value={billingMode}
                onChange={(e) => {
                  const m = e.target.value as BillingMode;
                  setBillingMode(m);
                  if (!editingStudent) {
                    setFeeAmount(
                      m === 'mensal' ? settings.defaultMonthlyRate : settings.defaultHourlyRate
                    );
                  }
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                <option value="mensal">Mensal</option>
                <option value="por_aula">Por aula</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-[#CBC5EB]">Valor (R$)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#CBC5EB]">Dia venc.</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dueDay}
                  onChange={(e) => setDueDay(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/12 pt-4 space-y-3">
            <p className="text-xs font-semibold text-[#F6C52A]">Horário habitual de aulas</p>
            <div className="flex flex-wrap gap-2">
              {CLASS_WEEKDAYS.map((wd) => {
                const selected = defaultDays.includes(wd);
                return (
                  <button
                    key={wd}
                    type="button"
                    onClick={() => toggleDay(wd)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                      selected
                        ? 'bg-[#F6C52A] text-[#100C53] border-[#F6C52A] font-semibold'
                        : 'bg-white/[0.05] text-[#CBC5EB] border-white/15 hover:text-white'
                    }`}
                  >
                    {WEEKDAY_SHORT[wd]}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#CBC5EB]">Horário</label>
                <input
                  type="time"
                  value={defaultStartTime}
                  onChange={(e) => setDefaultStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#CBC5EB]">Duração (min)</label>
                <input
                  type="number"
                  min={15}
                  max={240}
                  value={defaultDuration}
                  onChange={(e) => setDefaultDuration(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#CBC5EB]">Status</label>
                <select
                  value={active ? 'ativo' : 'inativo'}
                  onChange={(e) => setActive(e.target.value === 'ativo')}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Link padrão da sala (Meet / Zoom)</label>
              <input
                type="url"
                maxLength={500}
                value={defaultLink}
                onChange={(e) => setDefaultLink(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Salvando...' : editingStudent ? 'Salvar alterações' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student History Modal */}
      <Modal
        open={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title={detailStudent?.name || ''}
        subtitle={
          detailStudent
            ? `${detailStudent.type === 'turma' ? 'Turma' : 'Aluno'} · ${levelLabel(
                detailStudent.level
              )} · Início ${formatDateBR(detailStudent.startDate)}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {detailStudent && detailData && (
          <div className="space-y-5">
            <div className="rounded-xl bg-white/[0.05] border border-white/12 p-4 space-y-2 text-xs text-[#CBC5EB]">
              <p>
                <strong className="text-white">Objetivo:</strong>{' '}
                {detailStudent.goal || 'Não informado'}
              </p>
              <p>
                <strong className="text-white">Contato:</strong>{' '}
                {detailStudent.whatsapp || '—'} · {detailStudent.email || '—'}
              </p>
              <p className="tabular-nums">
                <strong className="text-white">Plano:</strong>{' '}
                {detailStudent.billingMode === 'mensal' ? 'Mensalidade' : 'Por aula'} de{' '}
                <span className="text-[#F6C52A] font-semibold">
                  {formatCurrencyBRL(detailStudent.feeAmount)}
                </span>{' '}
                (venc. dia {detailStudent.dueDay})
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
              <div className="rounded-xl bg-white/[0.05] border border-white/12 p-3">
                <p className="text-xl font-bold text-[#F6C52A]">
                  {detailData.stuLessons.filter((l) => l.status === 'realizada' || l.status === 'reposta').length}
                </p>
                <p className="text-[11px] text-[#CBC5EB]">Aulas concluídas</p>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 p-3">
                <p className="text-xl font-bold text-[#F58A7A]">
                  {detailData.stuLessons.filter((l) => l.status === 'falta').length}
                </p>
                <p className="text-[11px] text-[#CBC5EB]">Faltas</p>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 p-3">
                <p className="text-xl font-bold text-white">{detailData.stuNotes.length}</p>
                <p className="text-[11px] text-[#CBC5EB]">Anotações</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#F6C52A]">Histórico recente de aulas</h4>
              {detailData.stuLessons.length === 0 ? (
                <p className="text-xs text-[#CBC5EB]">Nenhuma aula registrada ainda.</p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {[...detailData.stuLessons]
                    .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`))
                    .slice(0, 12)
                    .map((l) => (
                      <div
                        key={l.id}
                        className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-white font-medium tabular-nums">
                            {formatDateBR(l.date)} · {l.startTime} ({l.durationMinutes} min)
                          </p>
                          {l.topic && <p className="text-[#CBC5EB] truncate">{l.topic}</p>}
                        </div>
                        <span
                          className={`capitalize font-semibold shrink-0 ${
                            l.status === 'falta' || l.status === 'cancelada'
                              ? 'text-[#F58A7A]'
                              : l.status === 'realizada' || l.status === 'reposta'
                              ? 'text-[#F6C52A]'
                              : 'text-white'
                          }`}
                        >
                          {l.status}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {detailData.stuLevels.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[#F6C52A]">Evolução de nível</h4>
                <div className="space-y-2">
                  {detailData.stuLevels.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 text-xs space-y-1"
                    >
                      <p className="text-white font-semibold tabular-nums">
                        {formatDateBR(h.date)} · Nível {h.fromLevel} → Nível {h.toLevel}
                      </p>
                      {h.observation && <p className="text-[#CBC5EB]">{h.observation}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
