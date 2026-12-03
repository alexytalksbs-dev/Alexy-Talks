import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { PageId } from '../types';
import {
  buildWhatsappBillingUrl,
  formatCurrencyBRL,
  formatDateBR,
  formatMonthYearBR,
  getFortalezaNowParts,
  minutesToTime,
  timeToMinutes,
} from '../utils/dateFormat';

interface PainelPageProps {
  onNavigate: (page: PageId) => void;
}

export const PainelPage: React.FC<PainelPageProps> = ({ onNavigate }) => {
  const { lessons, makeups, payments, settings, students, updateLessonStatus } = useAlexy();
  const now = getFortalezaNowParts();

  const todaysLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.date === now.dateISO && l.status !== 'cancelada')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [lessons, now.dateISO]
  );

  const nextLesson = useMemo(() => {
    const upcoming = lessons
      .filter((l) => {
        if (l.status !== 'agendada') return false;
        if (l.date > now.dateISO) return true;
        if (l.date === now.dateISO) {
          return timeToMinutes(l.startTime) >= timeToMinutes(now.timeHHMM) - 15;
        }
        return false;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    return upcoming[0] || null;
  }, [lessons, now.dateISO, now.timeHHMM]);

  const pendingMakeups = useMemo(
    () => makeups.filter((m) => m.status === 'pendente' || m.status === 'agendada'),
    [makeups]
  );

  const overduePayments = useMemo(
    () => payments.filter((p) => p.status === 'atrasado'),
    [payments]
  );

  const monthFinancials = useMemo(() => {
    const monthPayments = payments.filter((p) => p.referenceMonth === now.monthKey);
    const received = monthPayments
      .filter((p) => p.status === 'pago')
      .reduce((acc, p) => acc + p.amount, 0);
    const expected = monthPayments.reduce((acc, p) => acc + p.amount, 0);
    return { received, expected };
  }, [payments, now.monthKey]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#CBC5EB] tabular-nums">
            {formatDateBR(now.dateISO)} · Fortaleza (UTC-3)
          </p>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A] mt-0.5">
            Olá, Alexy Silva
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('calendario')}
            className="min-h-[42px] px-4 rounded-xl border border-white/20 text-xs sm:text-sm text-white hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 text-[#F6C52A]" />
            Calendário 2027
          </button>
          <button
            type="button"
            onClick={() => onNavigate('agenda')}
            className="min-h-[42px] px-4 rounded-xl bg-[#F6C52A] text-[#100C53] text-xs sm:text-sm font-semibold hover:brightness-105 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            Ver Agenda
          </button>
        </div>
      </div>

      {/* Next Lesson Highlight + 4 KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Next Class Anchor */}
        <div className="lg:col-span-1 glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border-[#F6C52A]/45">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#F6C52A]">Próxima aula</p>
            {nextLesson ? (
              <>
                <h2 className="text-2xl text-white leading-tight">{nextLesson.studentName}</h2>
                <p className="text-sm text-[#CBC5EB] tabular-nums">
                  {nextLesson.date === now.dateISO ? 'Hoje' : formatDateBR(nextLesson.date)} ·{' '}
                  <strong className="text-white">{nextLesson.startTime}</strong> (
                  {nextLesson.durationMinutes} min)
                </p>
                {nextLesson.topic && (
                  <p className="text-xs text-[#CBC5EB]/90 line-clamp-2">{nextLesson.topic}</p>
                )}
              </>
            ) : (
              <>
                <h2 className="text-xl text-white">Nenhuma aula próxima</h2>
                <p className="text-xs text-[#CBC5EB]">
                  Sua agenda está livre no momento.
                </p>
              </>
            )}
          </div>

          {nextLesson?.meetingLink ? (
            <a
              href={nextLesson.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 transition"
            >
              Entrar na sala
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl border border-white/20 text-white text-sm font-medium hover:bg-white/10 transition cursor-pointer"
            >
              Abrir agenda
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 4 Summary Metrics */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('agenda')}
            className="glass-card rounded-2xl p-4 sm:p-5 text-left hover:border-[#F6C52A]/45 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#CBC5EB]">Aulas de hoje</span>
              <Clock className="w-4 h-4 text-[#F6C52A]" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {todaysLessons.length}
            </p>
            <p className="text-xs text-[#CBC5EB] tabular-nums">
              {todaysLessons.filter((l) => l.status === 'realizada').length} concluída(s) ·{' '}
              {students.filter((s) => s.active).length} ativos
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reposicoes')}
            className="glass-card rounded-2xl p-4 sm:p-5 text-left hover:border-[#F6C52A]/45 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#CBC5EB]">Reposições pendentes</span>
              <RefreshCw className="w-4 h-4 text-[#F6C52A]" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-[#F6C52A] tabular-nums">
              {pendingMakeups.filter((m) => m.status === 'pendente').length}
            </p>
            <p className="text-xs text-[#CBC5EB] tabular-nums">
              {pendingMakeups.filter((m) => m.status === 'agendada').length} já reagendada(s)
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('financeiro')}
            className="glass-card rounded-2xl p-4 sm:p-5 text-left hover:border-[#F58A7A]/60 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#CBC5EB]">Pagamentos em atraso</span>
              <AlertCircle className="w-4 h-4 text-[#F58A7A]" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-[#F58A7A] tabular-nums">
              {overduePayments.length}
            </p>
            <p className="text-xs text-[#F58A7A] tabular-nums">
              {formatCurrencyBRL(overduePayments.reduce((a, p) => a + p.amount, 0))} em aberto
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('financeiro')}
            className="glass-card rounded-2xl p-4 sm:p-5 text-left hover:border-[#F6C52A]/45 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#CBC5EB]">Receita de {formatMonthYearBR(now.monthKey)}</span>
              <DollarSign className="w-4 h-4 text-[#F6C52A]" />
            </div>
            <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
              {formatCurrencyBRL(monthFinancials.received)}
            </p>
            <p className="text-xs text-[#CBC5EB] tabular-nums">
              Previsto: {formatCurrencyBRL(monthFinancials.expected)}
            </p>
          </button>
        </div>
      </div>

      {/* Today's Classes + Pending Makeups & Overdue Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Aulas de hoje */}
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-[#F6C52A]">Aulas de Hoje</h2>
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="text-xs text-[#CBC5EB] hover:text-white underline cursor-pointer"
            >
              Ver todas
            </button>
          </div>

          {todaysLessons.length === 0 ? (
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-5 text-center text-xs text-[#CBC5EB]">
              Nenhuma aula marcada para hoje ({formatDateBR(now.dateISO)}).
            </div>
          ) : (
            <div className="space-y-2.5">
              {todaysLessons.map((l) => {
                const end = minutesToTime(timeToMinutes(l.startTime) + l.durationMinutes);
                return (
                  <div
                    key={l.id}
                    className="rounded-xl bg-white/[0.05] border border-white/12 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-[#F6C52A] tabular-nums">
                        {l.startTime}–{end} · {l.studentType === 'turma' ? 'Turma' : 'Aluno'}
                      </p>
                      <p className="text-sm font-semibold text-white truncate">{l.studentName}</p>
                      {l.topic && <p className="text-xs text-[#CBC5EB] truncate">{l.topic}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {l.status === 'agendada' ? (
                        <button
                          type="button"
                          onClick={() => updateLessonStatus(l, 'realizada')}
                          className="min-h-[38px] px-3 rounded-xl bg-[#F6C52A]/15 border border-[#F6C52A]/50 text-[#F6C52A] text-xs font-semibold hover:bg-[#F6C52A]/25 cursor-pointer"
                        >
                          Concluir
                        </button>
                      ) : (
                        <span className="text-xs capitalize text-[#CBC5EB] font-medium px-2">
                          {l.status}
                        </span>
                      )}
                      {l.meetingLink && (
                        <a
                          href={l.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-[#F6C52A] text-[#100C53]"
                          title="Abrir link da aula"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pendências: Reposições & Atrasos */}
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-xl text-[#F6C52A]">Atenção Prioritária</h2>

          <div className="space-y-3">
            {overduePayments.map((p) => {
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
                  className="rounded-xl bg-[#F58A7A]/12 border border-[#F58A7A]/45 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F58A7A] tabular-nums">
                      Pagamento em atraso · Venc. {formatDateBR(p.dueDate)}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">
                      {p.studentName} · {formatCurrencyBRL(p.amount)}
                    </p>
                  </div>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[38px] px-3 rounded-xl bg-[#F58A7A] text-[#100C53] text-xs font-semibold inline-flex items-center shrink-0 hover:brightness-105"
                  >
                    Cobrar WhatsApp
                  </a>
                </div>
              );
            })}

            {pendingMakeups.slice(0, 4).map((m) => (
              <div
                key={m.id}
                onClick={() => onNavigate('reposicoes')}
                className="rounded-xl bg-white/[0.05] border border-white/12 p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-[#F6C52A]/45 transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F6C52A] tabular-nums">
                    Reposição {m.status === 'pendente' ? 'pendente' : 'agendada'} · Prazo{' '}
                    {formatDateBR(m.deadline)}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">{m.studentName}</p>
                  <p className="text-xs text-[#CBC5EB] truncate">
                    Original: {formatDateBR(m.originalDate)} às {m.originalTime}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#CBC5EB] shrink-0" />
              </div>
            ))}

            {overduePayments.length === 0 && pendingMakeups.length === 0 && (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-5 text-center text-xs text-[#CBC5EB]">
                Tudo em dia! Nenhuma pendência de reposição ou cobrança em atraso.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
