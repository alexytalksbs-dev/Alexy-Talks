import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck, CheckCircle2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { Makeup, MakeupCancelledBy, MakeupStatus } from '../types';
import {
  addDaysISO,
  findTimeConflicts,
  formatDateBR,
  getFortalezaNowParts,
} from '../utils/dateFormat';
import { Modal } from '../components/Modal';

const STATUS_LABELS: Record<MakeupStatus, string> = {
  pendente: 'Pendente',
  agendada: 'Agendada',
  concluida: 'Concluída',
  expirada: 'Expirada',
};

const CANCELLED_LABELS: Record<MakeupCancelledBy, string> = {
  aluno: 'Aluno',
  professor: 'Professor',
  feriado: 'Feriado / Outro',
};

export const ReposicoesPage: React.FC = () => {
  const {
    students,
    lessons,
    makeups,
    settings,
    saveMakeup,
    scheduleMakeupWithLesson,
    deleteMakeup,
    notify,
  } = useAlexy();

  const [filterStatus, setFilterStatus] = useState<'todos' | MakeupStatus>('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<Makeup | null>(null);

  // Create form state
  const [studentId, setStudentId] = useState('');
  const [originalDate, setOriginalDate] = useState(getFortalezaNowParts().dateISO);
  const [originalTime, setOriginalTime] = useState('19:00');
  const [reason, setReason] = useState('');
  const [cancelledBy, setCancelledBy] = useState<MakeupCancelledBy>('aluno');
  const [deadline, setDeadline] = useState(addDaysISO(getFortalezaNowParts().dateISO, 30));

  // Schedule modal state
  const [newDate, setNewDate] = useState(addDaysISO(getFortalezaNowParts().dateISO, 3));
  const [newTime, setNewTime] = useState('15:00');
  const [durationMinutes, setDurationMinutes] = useState(settings.defaultDuration);
  const [meetingLink, setMeetingLink] = useState('');

  const filtered = useMemo(() => {
    return makeups.filter((m) => filterStatus === 'todos' || m.status === filterStatus);
  }, [makeups, filterStatus]);

  const scheduleConflicts = useMemo(
    () =>
      scheduleTarget
        ? findTimeConflicts(lessons, newDate, newTime, durationMinutes)
        : [],
    [scheduleTarget, lessons, newDate, newTime, durationMinutes]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) {
      notify('Selecione um aluno ou turma.', 'coral');
      return;
    }
    await saveMakeup({
      studentId: stu.id,
      studentName: stu.name,
      originalLessonId: '',
      originalDate,
      originalTime,
      reason,
      cancelledBy,
      deadline,
      newDate: '',
      newTime: '',
      newLessonId: '',
      status: 'pendente',
      isSample: false,
    });
    setFormOpen(false);
    setReason('');
    notify('Pendência de reposição registrada!', 'success');
  };

  const openScheduleModal = (m: Makeup) => {
    const stu = students.find((s) => s.id === m.studentId);
    setScheduleTarget(m);
    setNewDate(m.newDate || addDaysISO(getFortalezaNowParts().dateISO, 2));
    setNewTime(m.newTime || stu?.defaultStartTime || '15:00');
    setDurationMinutes(stu?.defaultDuration || settings.defaultDuration);
    setMeetingLink(stu?.defaultLink || '');
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget) return;
    await scheduleMakeupWithLesson(scheduleTarget, newDate, newTime, durationMinutes, meetingLink);
    setScheduleTarget(null);
  };

  const markCompleted = async (m: Makeup) => {
    await saveMakeup(
      {
        studentId: m.studentId,
        studentName: m.studentName,
        originalLessonId: m.originalLessonId,
        originalDate: m.originalDate,
        originalTime: m.originalTime,
        reason: m.reason,
        cancelledBy: m.cancelledBy,
        deadline: m.deadline,
        newDate: m.newDate,
        newTime: m.newTime,
        newLessonId: m.newLessonId,
        status: 'concluida',
        isSample: m.isSample,
      },
      m.id
    );
    notify('Reposição marcada como concluída!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Reposições</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            Controle de aulas canceladas, prazos e reagendamentos
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (students.length > 0) setStudentId(students[0].id);
            setFormOpen(true);
          }}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nova pendência
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['todos', 'pendente', 'agendada', 'concluida', 'expirada'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
              filterStatus === st
                ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
                : 'bg-white/[0.06] text-[#CBC5EB] hover:text-white'
            }`}
          >
            {st === 'todos' ? 'Todas' : STATUS_LABELS[st]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <RefreshCw className="w-10 h-10 text-[#F6C52A]/70 mx-auto" />
          <h2 className="text-xl text-white">Nenhuma reposição neste status</h2>
          <p className="text-sm text-[#CBC5EB]">
            Ao marcar uma aula para repor na Agenda, a pendência é criada aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const isOverdue = m.status === 'pendente' && m.deadline < getFortalezaNowParts().dateISO;
            return (
              <div
                key={m.id}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span
                      className={`font-semibold ${
                        m.status === 'pendente' || m.status === 'expirada' || isOverdue
                          ? 'text-[#F58A7A]'
                          : 'text-[#F6C52A]'
                      }`}
                    >
                      {STATUS_LABELS[m.status]}
                    </span>
                    <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                    <span className="text-[#CBC5EB]">
                      Cancelada por: <strong className="text-white">{CANCELLED_LABELS[m.cancelledBy]}</strong>
                    </span>
                    <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                    <span className={isOverdue ? 'text-[#F58A7A] font-semibold' : 'text-[#CBC5EB]'}>
                      Prazo: {formatDateBR(m.deadline)}
                    </span>
                    {m.isSample && (
                      <>
                        <span aria-hidden="true" className="text-[#CBC5EB]">·</span>
                        <span className="text-[#F6C52A]">Exemplo</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-xl text-white truncate">{m.studentName}</h3>
                  <p className="text-xs text-[#CBC5EB] tabular-nums">
                    Aula original: <strong className="text-white">{formatDateBR(m.originalDate)}</strong> às{' '}
                    <strong className="text-white">{m.originalTime}</strong>
                    {m.reason && ` · Motivo: ${m.reason}`}
                  </p>
                  {m.newDate && (
                    <p className="text-xs text-[#F6C52A] font-medium tabular-nums">
                      Nova data agendada: {formatDateBR(m.newDate)} às {m.newTime}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(m.status === 'pendente' || m.status === 'agendada') && (
                    <button
                      type="button"
                      onClick={() => openScheduleModal(m)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-xs hover:brightness-105 cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      {m.newDate ? 'Alterar data' : 'Agendar nova data'}
                    </button>
                  )}

                  {m.status !== 'concluida' && (
                    <button
                      type="button"
                      onClick={() => markCompleted(m)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-white/20 text-white hover:bg-white/10 text-xs font-medium cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#F6C52A]" />
                      Concluir
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteMakeup(m.id)}
                    aria-label="Excluir reposição"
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

      {/* New Makeup Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Nova Pendência de Reposição"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Aluno ou turma *</label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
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
              <label className="text-xs text-[#CBC5EB]">Data da aula original</label>
              <input
                type="date"
                required
                value={originalDate}
                onChange={(e) => setOriginalDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Horário original</label>
              <input
                type="time"
                required
                value={originalTime}
                onChange={(e) => setOriginalTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Quem cancelou?</label>
              <select
                value={cancelledBy}
                onChange={(e) => setCancelledBy(e.target.value as MakeupCancelledBy)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                <option value="aluno">Aluno</option>
                <option value="professor">Professor</option>
                <option value="feriado">Feriado / Outro</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Prazo limite</label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Motivo</label>
            <textarea
              rows={2}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Descreva o motivo do cancelamento ou remarcação..."
              className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Salvar pendência
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule New Date Modal */}
      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Agendar Nova Data de Reposição"
        subtitle={
          scheduleTarget
            ? `${scheduleTarget.studentName} · Original ${formatDateBR(scheduleTarget.originalDate)}`
            : ''
        }
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Nova data *</label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Novo horário *</label>
              <input
                type="time"
                required
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Duração (min)</label>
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

          {scheduleConflicts.length > 0 && (
            <div className="rounded-xl bg-[#F58A7A]/15 border border-[#F58A7A]/60 p-3 flex items-start gap-2 text-xs text-[#F58A7A]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Conflito de horário detectado!</p>
                {scheduleConflicts.map((c) => (
                  <p key={c.id} className="text-white">
                    Já existe aula com {c.studentName} às {c.startTime}.
                  </p>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Link da aula</label>
            <input
              type="url"
              maxLength={500}
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setScheduleTarget(null)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Confirmar e adicionar à Agenda
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
