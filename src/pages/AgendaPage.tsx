import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Clock,
  Edit2,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { Lesson, LessonStatus, PageId } from '../types';
import { getHolidayForDate, getRecessForDate } from '../utils/calendar2027';
import {
  addDaysISO,
  findTimeConflicts,
  formatDateBR,
  getFortalezaNowParts,
  getWeekdayKey,
  minutesToTime,
  timeToMinutes,
  WEEKDAY_SHORT,
} from '../utils/dateFormat';
import { Modal } from '../components/Modal';

const STATUS_LABELS: Record<LessonStatus, string> = {
  agendada: 'Agendada',
  realizada: 'Realizada',
  falta: 'Falta',
  cancelada: 'Cancelada',
  reposta: 'Reposta',
};

interface AgendaPageProps {
  onNavigate: (page: PageId) => void;
}

export const AgendaPage: React.FC<AgendaPageProps> = ({ onNavigate }) => {
  const {
    students,
    lessons,
    settings,
    saveLesson,
    updateLessonStatus,
    deleteLesson,
    notify,
  } = useAlexy();

  const [filterStudentId, setFilterStudentId] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  const [batchOpen, setBatchOpen] = useState(false);
  const [batchStudentId, setBatchStudentId] = useState('');
  const [batchStartDate, setBatchStartDate] = useState('2027-01-04');
  const [batchEndDate, setBatchEndDate] = useState('2027-01-28');
  const [batchLoading, setBatchLoading] = useState(false);

  const [makeupPromptLesson, setMakeupPromptLesson] = useState<Lesson | null>(null);
  const [makeupReason, setMakeupReason] = useState('');
  const [makeupCancelledBy, setMakeupCancelledBy] = useState<'aluno' | 'professor' | 'feriado'>('aluno');

  // Form fields
  const [studentId, setStudentId] = useState('');
  const [date, setDate] = useState(getFortalezaNowParts().dateISO);
  const [startTime, setStartTime] = useState('19:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [meetingLink, setMeetingLink] = useState('');
  const [status, setStatus] = useState<LessonStatus>('agendada');
  const [topic, setTopic] = useState('');
  const [autoCreateMakeup, setAutoCreateMakeup] = useState(true);
  const [saving, setSaving] = useState(false);

  const conflicts = useMemo(
    () => findTimeConflicts(lessons, date, startTime, durationMinutes, editingLesson?.id),
    [lessons, date, startTime, durationMinutes, editingLesson?.id]
  );

  const dayHoliday = useMemo(
    () => (date ? getHolidayForDate(date, settings.holidays) : undefined),
    [date, settings.holidays]
  );

  const dayRecess = useMemo(
    () => (date ? getRecessForDate(date, settings.recesses) : undefined),
    [date, settings.recesses]
  );

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (filterStudentId !== 'todos' && l.studentId !== filterStudentId) return false;
      if (filterStatus !== 'todos' && l.status !== filterStatus) return false;
      return true;
    });
  }, [lessons, filterStudentId, filterStatus]);

  const openNew = () => {
    if (students.length === 0) {
      notify('Cadastre um aluno ou turma antes de agendar.', 'coral');
      onNavigate('alunos');
      return;
    }
    const first = students[0];
    setEditingLesson(null);
    setStudentId(first.id);
    setDate(getFortalezaNowParts().dateISO);
    setStartTime(first.defaultStartTime || '19:00');
    setDurationMinutes(first.defaultDuration || settings.defaultDuration);
    setMeetingLink(first.defaultLink || '');
    setStatus('agendada');
    setTopic('');
    setAutoCreateMakeup(true);
    setFormOpen(true);
  };

  const openEdit = (l: Lesson) => {
    setEditingLesson(l);
    setStudentId(l.studentId);
    setDate(l.date);
    setStartTime(l.startTime);
    setDurationMinutes(l.durationMinutes);
    setMeetingLink(l.meetingLink);
    setStatus(l.status);
    setTopic(l.topic);
    setAutoCreateMakeup(false);
    setFormOpen(true);
  };

  const handleStudentChange = (id: string) => {
    setStudentId(id);
    const stu = students.find((s) => s.id === id);
    if (stu && !editingLesson) {
      if (stu.defaultStartTime) setStartTime(stu.defaultStartTime);
      if (stu.defaultDuration) setDurationMinutes(stu.defaultDuration);
      if (stu.defaultLink) setMeetingLink(stu.defaultLink);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    setSaving(true);
    try {
      const savedId = await saveLesson(
        {
          studentId: stu.id,
          studentName: stu.name,
          studentType: stu.type,
          date,
          startTime,
          durationMinutes: Number(durationMinutes) || 60,
          meetingLink,
          status,
          needsMakeup: editingLesson?.needsMakeup || false,
          makeupId: editingLesson?.makeupId || '',
          topic,
          isSample: false,
        },
        editingLesson?.id
      );

      if ((status === 'falta' || status === 'cancelada') && autoCreateMakeup && !editingLesson?.makeupId) {
        const createdLesson: Lesson = {
          id: savedId,
          ownerId: '',
          studentId: stu.id,
          studentName: stu.name,
          studentType: stu.type,
          date,
          startTime,
          durationMinutes: Number(durationMinutes) || 60,
          meetingLink,
          status,
          needsMakeup: true,
          makeupId: '',
          topic,
          isSample: false,
        };
        await updateLessonStatus(createdLesson, status, {
          createMakeup: true,
          reason: status === 'falta' ? 'Falta registrada na agenda.' : 'Aula cancelada.',
          cancelledBy: status === 'falta' ? 'aluno' : 'professor',
        });
      }

      setFormOpen(false);
      notify(editingLesson ? 'Aula atualizada!' : 'Aula agendada!', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === batchStudentId);
    if (!stu) return;
    if (stu.defaultDays.length === 0 || !stu.defaultStartTime) {
      notify('Configure os dias e horário habitual do aluno primeiro.', 'coral');
      return;
    }

    setBatchLoading(true);
    let created = 0;
    let skippedConflicts = 0;

    try {
      let cursor = batchStartDate;
      let guard = 0;
      while (cursor <= batchEndDate && guard < 120) {
        guard++;
        const wd = getWeekdayKey(cursor);
        const holiday = getHolidayForDate(cursor, settings.holidays);
        const recess = getRecessForDate(cursor, settings.recesses);
        if (stu.defaultDays.includes(wd) && !holiday && !recess) {
          const overlap = findTimeConflicts(lessons, cursor, stu.defaultStartTime, stu.defaultDuration);
          if (overlap.length > 0) {
            skippedConflicts++;
          } else {
            await saveLesson({
              studentId: stu.id,
              studentName: stu.name,
              studentType: stu.type,
              date: cursor,
              startTime: stu.defaultStartTime,
              durationMinutes: stu.defaultDuration || 60,
              meetingLink: stu.defaultLink || '',
              status: 'agendada',
              needsMakeup: false,
              makeupId: '',
              topic: 'Aula recorrente de Business English',
              isSample: false,
            });
            created++;
          }
        }
        cursor = addDaysISO(cursor, 1);
      }

      setBatchOpen(false);
      notify(
        `${created} aula(s) geradas${skippedConflicts ? ` (${skippedConflicts} ignoradas por conflito)` : ''}.`,
        'success'
      );
    } finally {
      setBatchLoading(false);
    }
  };

  const handleQuickMakeup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!makeupPromptLesson) return;
    await updateLessonStatus(makeupPromptLesson, 'cancelada', {
      createMakeup: true,
      reason: makeupReason || 'Marcada para reposição',
      cancelledBy: makeupCancelledBy,
    });
    setMakeupPromptLesson(null);
    setMakeupReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Agenda de Aulas</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            Horários por aluno ou turma, links e alerta automático de conflitos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (students.length === 0) {
                notify('Cadastre um aluno ou turma primeiro.', 'coral');
                return;
              }
              setBatchStudentId(students[0].id);
              setBatchOpen(true);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/20 text-white hover:bg-white/10 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4 text-[#F6C52A]" />
            Gerar recorrentes
          </button>
          <button
            type="button"
            onClick={openNew}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nova aula
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card-soft rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['todos', 'agendada', 'realizada', 'falta', 'cancelada', 'reposta'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
                    : 'bg-white/[0.06] text-[#CBC5EB] hover:text-white'
                }`}
              >
                {st === 'todos' ? 'Todos status' : STATUS_LABELS[st]}
              </button>
            )
          )}
        </div>

        <select
          value={filterStudentId}
          onChange={(e) => setFilterStudentId(e.target.value)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-xs sm:text-sm text-white max-w-xs"
        >
          <option value="todos">Todos os alunos e turmas</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Lessons List */}
      {filteredLessons.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <Clock className="w-10 h-10 text-[#F6C52A]/70 mx-auto" />
          <h2 className="text-xl text-white">Nenhuma aula neste filtro</h2>
          <p className="text-sm text-[#CBC5EB]">
            Agende uma aula avulsa ou gere o cronograma recorrente de um aluno.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLessons.map((l) => {
            const endTime = minutesToTime(timeToMinutes(l.startTime) + l.durationMinutes);
            const wd = WEEKDAY_SHORT[getWeekdayKey(l.date)];
            const hasConflict =
              findTimeConflicts(lessons, l.date, l.startTime, l.durationMinutes, l.id).length > 0;
            const isAlert = l.status === 'falta' || l.status === 'cancelada';

            return (
              <div
                key={l.id}
                className={`glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  hasConflict ? 'border-[#F58A7A]' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-[#F6C52A]">
                      {wd}, {formatDateBR(l.date)}
                    </span>
                    <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                    <span className="text-white font-medium">
                      {l.startTime}–{endTime} ({l.durationMinutes} min)
                    </span>
                    <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                    <span className="text-[#CBC5EB]">
                      {l.studentType === 'turma' ? 'Turma' : 'Aluno'}
                    </span>
                    {l.isSample && (
                      <>
                        <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                        <span className="text-[#F6C52A]">Exemplo</span>
                      </>
                    )}
                    {hasConflict && (
                      <span className="inline-flex items-center gap-1 text-[#F58A7A] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Conflito de horário
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl text-white truncate">{l.studentName}</h3>
                  {l.topic && <p className="text-xs text-[#CBC5EB] truncate">{l.topic}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={l.status}
                    onChange={(e) => {
                      const next = e.target.value as LessonStatus;
                      if ((next === 'falta' || next === 'cancelada') && !l.makeupId) {
                        setMakeupPromptLesson(l);
                        setMakeupCancelledBy(next === 'falta' ? 'aluno' : 'professor');
                        setMakeupReason(
                          next === 'falta' ? 'Falta do aluno' : 'Cancelamento de aula'
                        );
                      } else {
                        updateLessonStatus(l, next);
                      }
                    }}
                    aria-label={`Status da aula de ${l.studentName}`}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      isAlert
                        ? 'bg-[#F58A7A]/15 border-[#F58A7A]/50 text-[#F58A7A]'
                        : l.status === 'realizada' || l.status === 'reposta'
                        ? 'bg-[#F6C52A]/15 border-[#F6C52A]/50 text-[#F6C52A]'
                        : 'bg-[#100C53] border-white/20 text-white'
                    }`}
                  >
                    {Object.entries(STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k} className="bg-[#100C53] text-white">
                        {label}
                      </option>
                    ))}
                  </select>

                  {!l.makeupId && (
                    <button
                      type="button"
                      onClick={() => {
                        setMakeupPromptLesson(l);
                        setMakeupCancelledBy('aluno');
                        setMakeupReason('');
                      }}
                      title="Criar pendência de reposição"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-[#F6C52A]/40 text-[#F6C52A] hover:bg-[#F6C52A]/15 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Marcar para repor
                    </button>
                  )}

                  {l.makeupId && (
                    <button
                      type="button"
                      onClick={() => onNavigate('reposicoes')}
                      className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] text-[#CBC5EB] hover:text-white text-xs cursor-pointer"
                    >
                      Ver reposição
                    </button>
                  )}

                  {l.meetingLink && (
                    <a
                      href={l.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#F6C52A] text-[#100C53] hover:brightness-105"
                      title="Abrir sala da aula"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => openEdit(l)}
                    aria-label="Editar aula"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/15 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLesson(l.id)}
                    aria-label="Excluir aula"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F58A7A] hover:bg-[#F58A7A]/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Lesson Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingLesson ? 'Editar Aula' : 'Agendar Nova Aula'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Aluno ou turma *</label>
            <select
              value={studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.type === 'turma' ? 'Turma' : 'Aluno'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Data *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Horário *</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Duração (min) *</label>
              <input
                type="number"
                min={15}
                max={240}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          {/* Live Time Conflict & Holiday Alerts */}
          {conflicts.length > 0 && (
            <div className="rounded-xl bg-[#F58A7A]/15 border border-[#F58A7A]/60 p-3.5 flex items-start gap-2.5 text-xs text-[#F58A7A]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Alerta de conflito de horário!</p>
                {conflicts.map((c) => (
                  <p key={c.id} className="text-white">
                    Sobrepõe com <strong>{c.studentName}</strong> às {c.startTime} ({c.durationMinutes} min).
                  </p>
                ))}
              </div>
            </div>
          )}

          {(dayHoliday || dayRecess) && (
            <div className="rounded-xl bg-[#F58A7A]/12 border border-[#F58A7A]/40 p-3 text-xs text-[#F58A7A]">
              Atenção: {formatDateBR(date)} coincide com{' '}
              <strong>{dayHoliday?.name || dayRecess?.name}</strong>.
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Link da aula (Meet / Zoom)</label>
            <input
              type="url"
              maxLength={500}
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LessonStatus)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Tema da aula</label>
              <input
                type="text"
                maxLength={200}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex: Negotiations & Contract Clauses"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
          </div>

          {(status === 'falta' || status === 'cancelada') && !editingLesson?.makeupId && (
            <label className="flex items-center gap-2.5 text-xs text-[#F6C52A] cursor-pointer">
              <input
                type="checkbox"
                checked={autoCreateMakeup}
                onChange={(e) => setAutoCreateMakeup(e.target.checked)}
                className="w-4 h-4 accent-[#F6C52A]"
              />
              Criar pendência automática em Reposições
            </label>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Salvando...' : editingLesson ? 'Salvar' : 'Agendar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Generate Recurring Batch Modal */}
      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title="Gerar Aulas Recorrentes"
        subtitle="Pula automaticamente sextas a domingos, feriados e recessos de 2027"
      >
        <form onSubmit={handleGenerateBatch} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Aluno ou turma</label>
            <select
              value={batchStudentId}
              onChange={(e) => setBatchStudentId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.defaultDays.map((d) => WEEKDAY_SHORT[d]).join(', ') || 'sem dias'} ·{' '}
                  {s.defaultStartTime || 'sem horário'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">De</label>
              <input
                type="date"
                required
                value={batchStartDate}
                onChange={(e) => setBatchStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Até</label>
              <input
                type="date"
                required
                value={batchEndDate}
                onChange={(e) => setBatchEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setBatchOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={batchLoading}
              className="min-h-[44px] px-5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {batchLoading ? 'Gerando...' : 'Gerar cronograma'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark for Makeup Modal */}
      <Modal
        open={Boolean(makeupPromptLesson)}
        onClose={() => setMakeupPromptLesson(null)}
        title="Marcar Aula para Reposição"
        subtitle={
          makeupPromptLesson
            ? `${makeupPromptLesson.studentName} · ${formatDateBR(makeupPromptLesson.date)} às ${makeupPromptLesson.startTime}`
            : ''
        }
      >
        <form onSubmit={handleQuickMakeup} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Quem cancelou / motivou?</label>
            <select
              value={makeupCancelledBy}
              onChange={(e) =>
                setMakeupCancelledBy(e.target.value as 'aluno' | 'professor' | 'feriado')
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
            >
              <option value="aluno">Aluno</option>
              <option value="professor">Professor (Alexy)</option>
              <option value="feriado">Feriado / Outro</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Motivo</label>
            <input
              type="text"
              maxLength={300}
              value={makeupReason}
              onChange={(e) => setMakeupReason(e.target.value)}
              placeholder="Ex: Viagem de trabalho, imprevisto de agenda..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMakeupPromptLesson(null)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Criar pendência de reposição
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
