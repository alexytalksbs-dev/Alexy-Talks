import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, ExternalLink, Plus } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { Lesson, PageId } from '../types';
import {
  countTeachingDays2027Total,
  getDaysInMonth,
  getHolidayForDate,
  getRecessForDate,
  isTeachingDay,
  MONTHS_PT,
} from '../utils/calendar2027';
import {
  addDaysISO,
  formatDateBR,
  getFortalezaNowParts,
  getWeekdayKey,
  getWeekRangeISO,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
} from '../utils/dateFormat';
import { Modal } from '../components/Modal';

type CalendarViewMode = 'anual' | 'mensal' | 'semanal';

interface CalendarioPageProps {
  onNavigate: (page: PageId) => void;
}

export const CalendarioPage: React.FC<CalendarioPageProps> = ({ onNavigate }) => {
  const { settings, lessons, students, saveLesson, notify } = useAlexy();
  const [viewMode, setViewMode] = useState<CalendarViewMode>('anual');
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0..11 in 2027
  const [weekAnchor, setWeekAnchor] = useState<string>('2027-01-04');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const [newLessonStudentId, setNewLessonStudentId] = useState('');
  const [newLessonTime, setNewLessonTime] = useState('19:00');
  const [newLessonDuration, setNewLessonDuration] = useState(60);
  const [newLessonTopic, setNewLessonTopic] = useState('');

  const todayISO = getFortalezaNowParts().dateISO;

  const { monthly: monthlyCounts, total: totalYearDays } = useMemo(
    () => countTeachingDays2027Total(settings.holidays, settings.recesses),
    [settings.holidays, settings.recesses]
  );

  const lessonsByDate = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const l of lessons) {
      const list = map.get(l.date) || [];
      list.push(l);
      map.set(l.date, list);
    }
    return map;
  }, [lessons]);

  const openDayModal = (dateISO: string) => {
    setSelectedDate(dateISO);
    setQuickAddOpen(false);
    if (!newLessonStudentId && students.length > 0) {
      setNewLessonStudentId(students[0].id);
      setNewLessonDuration(students[0].defaultDuration || settings.defaultDuration);
      setNewLessonTime(students[0].defaultStartTime || '19:00');
    }
  };

  const handleQuickAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const stu = students.find((s) => s.id === newLessonStudentId);
    if (!stu) {
      notify('Selecione um aluno ou turma.', 'coral');
      return;
    }

    await saveLesson({
      studentId: stu.id,
      studentName: stu.name,
      studentType: stu.type,
      date: selectedDate,
      startTime: newLessonTime,
      durationMinutes: Number(newLessonDuration) || 60,
      meetingLink: stu.defaultLink || '',
      status: 'agendada',
      needsMakeup: false,
      makeupId: '',
      topic: newLessonTopic || 'Business English Session',
      isSample: false,
    });
    setQuickAddOpen(false);
    setNewLessonTopic('');
    notify(`Aula agendada para ${formatDateBR(selectedDate)}.`, 'success');
  };

  const renderMonthGrid = (monthIdx: number, compact = false) => {
    const daysCount = getDaysInMonth(2027, monthIdx);
    const firstDate = new Date(Date.UTC(2027, monthIdx, 1, 12, 0, 0));
    // Monday-first grid: Mon=0 .. Sun=6
    const startOffset = (firstDate.getUTCDay() + 6) % 7;
    const cells: (number | null)[] = [
      ...Array.from({ length: startOffset }, () => null),
      ...Array.from({ length: daysCount }, (_, i) => i + 1),
    ];

    const weekdayHeaders = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

    return (
      <div className={compact ? 'space-y-2' : 'space-y-3'}>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdayHeaders.map((wd, idx) => (
            <span
              key={idx}
              className={`text-[11px] font-semibold ${
                idx < 4 ? 'text-[#CBC5EB]' : 'text-[#CBC5EB]/45'
              }`}
            >
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />;

            const dateISO = `2027-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const holiday = getHolidayForDate(dateISO, settings.holidays);
            const recess = getRecessForDate(dateISO, settings.recesses);
            const teaching = isTeachingDay(dateISO, settings.holidays, settings.recesses);
            const dayLessons = lessonsByDate.get(dateISO) || [];
            const isToday = dateISO === todayISO;

            let circleClass =
              'text-[#CBC5EB]/60 hover:bg-white/10 border border-transparent';

            if (holiday) {
              circleClass = holiday.dashed
                ? 'border-2 border-dashed border-[#F58A7A] bg-[#F58A7A]/15 text-[#F58A7A] font-semibold'
                : 'border border-[#F58A7A]/80 bg-[#F58A7A]/20 text-[#F58A7A] font-semibold';
            } else if (recess) {
              circleClass =
                'border border-[#F58A7A]/40 bg-[#F58A7A]/10 text-[#F58A7A]/80';
            } else if (teaching) {
              circleClass =
                'bg-[#F6C52A] text-[#100C53] font-bold shadow-sm hover:brightness-110';
            }

            return (
              <button
                key={dateISO}
                type="button"
                onClick={() => openDayModal(dateISO)}
                title={
                  holiday
                    ? `${formatDateBR(dateISO)} — ${holiday.name}`
                    : recess
                    ? `${formatDateBR(dateISO)} — ${recess.name}`
                    : `${formatDateBR(dateISO)}${dayLessons.length ? ` · ${dayLessons.length} aula(s)` : ''}`
                }
                className={`relative mx-auto flex flex-col items-center justify-center rounded-full transition cursor-pointer tabular-nums ${
                  compact
                    ? 'w-8 h-8 text-xs'
                    : 'w-10 h-10 sm:w-11 sm:h-11 text-sm min-h-[40px]'
                } ${circleClass} ${isToday ? 'ring-2 ring-white ring-offset-2 ring-offset-[#100C53]' : ''}`}
              >
                <span>{day}</span>
                {dayLessons.length > 0 && (
                  <span
                    className={`absolute -bottom-0.5 w-1.5 h-1.5 rounded-full ${
                      teaching ? 'bg-[#100C53]' : 'bg-[#F6C52A]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const selectedDayInfo = useMemo(() => {
    if (!selectedDate) return null;
    const holiday = getHolidayForDate(selectedDate, settings.holidays);
    const recess = getRecessForDate(selectedDate, settings.recesses);
    const teaching = isTeachingDay(selectedDate, settings.holidays, settings.recesses);
    const dayLessons = (lessonsByDate.get(selectedDate) || []).sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    const wdKey = getWeekdayKey(selectedDate);
    return { holiday, recess, teaching, dayLessons, wdLabel: WEEKDAY_LABELS[wdKey] };
  }, [selectedDate, settings.holidays, settings.recesses, lessonsByDate]);

  const weekDays = useMemo(() => getWeekRangeISO(weekAnchor).days, [weekAnchor]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Calendário Letivo 2027</h1>
          <p className="text-sm text-[#CBC5EB] mt-1 tabular-nums">
            Seg a Qui (jan–nov) · <strong className="text-white">{totalYearDays} dias de aula no ano</strong>
          </p>
        </div>

        {/* View Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.07] border border-white/12 self-start">
          {(['anual', 'mensal', 'semanal'] as CalendarViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium capitalize transition cursor-pointer whitespace-nowrap ${
                viewMode === mode
                  ? 'bg-[#F6C52A] text-[#100C53] font-semibold'
                  : 'text-[#CBC5EB] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="glass-card-soft rounded-2xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#CBC5EB]">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-[#F6C52A] inline-block" />
          <span>Dia de aula (Seg–Qui)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full border border-[#F58A7A] bg-[#F58A7A]/20 inline-block" />
          <span>Feriado / Sem aula</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full border-2 border-dashed border-[#F58A7A] bg-[#F58A7A]/15 inline-block" />
          <span>25/03 · Data Magna do Ceará</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[#F58A7A] font-medium">10/02 · Cinzas (sem aula até 14h)</span>
        </div>
      </div>

      {/* ANNUAL VIEW */}
      {viewMode === 'anual' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {MONTHS_PT.map((monthName, idx) => (
            <div key={monthName} className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonth(idx);
                    setViewMode('mensal');
                  }}
                  className="font-display-italic text-lg text-[#F6C52A] hover:underline cursor-pointer"
                >
                  {monthName}
                </button>
                <span className="text-xs font-medium text-[#CBC5EB] tabular-nums">
                  {monthlyCounts[idx]} {monthlyCounts[idx] === 1 ? 'dia de aula' : 'dias de aula'}
                </span>
              </div>
              {renderMonthGrid(idx, true)}
            </div>
          ))}
        </div>
      )}

      {/* MONTHLY VIEW */}
      {viewMode === 'mensal' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => (m === 0 ? 11 : m - 1))}
                aria-label="Mês anterior"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <h2 className="text-2xl text-[#F6C52A]">{MONTHS_PT[selectedMonth]} 2027</h2>
                <p className="text-xs text-[#CBC5EB] tabular-nums">
                  {monthlyCounts[selectedMonth]} dias letivos previstos
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => (m === 11 ? 0 : m + 1))}
                aria-label="Próximo mês"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {renderMonthGrid(selectedMonth, false)}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="text-lg text-[#F6C52A]">Feriados e Recessos do Mês</h3>
            <div className="space-y-2.5">
              {settings.holidays
                .filter((h) => h.date.startsWith(`2027-${String(selectedMonth + 1).padStart(2, '0')}`))
                .map((h) => (
                  <div
                    key={h.id}
                    className={`rounded-xl p-3 bg-[#F58A7A]/12 text-xs space-y-1 ${
                      h.dashed
                        ? 'border-2 border-dashed border-[#F58A7A]/80'
                        : 'border border-[#F58A7A]/35'
                    }`}
                  >
                    <p className="font-semibold text-[#F58A7A] tabular-nums">
                      {formatDateBR(h.date)} · {WEEKDAY_LABELS[getWeekdayKey(h.date)]}
                    </p>
                    <p className="text-white">{h.name}</p>
                  </div>
                ))}
              {settings.recesses
                .filter((r) => {
                  const mStr = `2027-${String(selectedMonth + 1).padStart(2, '0')}`;
                  return r.startDate.slice(0, 7) <= mStr && r.endDate.slice(0, 7) >= mStr;
                })
                .map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl p-3 bg-[#F58A7A]/12 border border-[#F58A7A]/35 text-xs space-y-1"
                  >
                    <p className="font-semibold text-[#F58A7A] tabular-nums">
                      {formatDateBR(r.startDate)} a {formatDateBR(r.endDate)}
                    </p>
                    <p className="text-white">{r.name}</p>
                  </div>
                ))}

              {settings.holidays.filter((h) =>
                h.date.startsWith(`2027-${String(selectedMonth + 1).padStart(2, '0')}`)
              ).length === 0 &&
                selectedMonth < 11 && (
                  <p className="text-xs text-[#CBC5EB]">
                    Nenhum feriado ou recesso cadastrado neste mês.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}

      {/* WEEKLY VIEW */}
      {viewMode === 'semanal' && (
        <div className="glass-card rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekAnchor((d) => addDaysISO(d, -7))}
                aria-label="Semana anterior"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-xl text-[#F6C52A] tabular-nums">
                  Semana de {formatDateBR(weekDays[0])} a {formatDateBR(weekDays[6])}
                </h2>
                <p className="text-xs text-[#CBC5EB]">Clique em um dia para ver ou agendar aulas</p>
              </div>
              <button
                type="button"
                onClick={() => setWeekAnchor((d) => addDaysISO(d, 7))}
                aria-label="Próxima semana"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <input
              type="date"
              value={weekAnchor}
              onChange={(e) => e.target.value && setWeekAnchor(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDays.map((dateISO) => {
              const wd = getWeekdayKey(dateISO);
              const holiday = getHolidayForDate(dateISO, settings.holidays);
              const recess = getRecessForDate(dateISO, settings.recesses);
              const teaching = isTeachingDay(dateISO, settings.holidays, settings.recesses);
              const dayLessons = (lessonsByDate.get(dateISO) || []).sort((a, b) =>
                a.startTime.localeCompare(b.startTime)
              );

              return (
                <div
                  key={dateISO}
                  onClick={() => openDayModal(dateISO)}
                  className={`rounded-2xl p-3.5 border transition cursor-pointer flex flex-col gap-2.5 min-h-[150px] ${
                    holiday?.dashed
                      ? 'border-2 border-dashed border-[#F58A7A] bg-[#F58A7A]/10'
                      : holiday || recess
                      ? 'border-[#F58A7A]/45 bg-[#F58A7A]/10'
                      : teaching
                      ? 'border-[#F6C52A]/40 bg-white/[0.06] hover:bg-white/[0.09]'
                      : 'border-white/10 bg-white/[0.03] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#CBC5EB]">
                      {WEEKDAY_SHORT[wd]}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${
                        teaching
                          ? 'bg-[#F6C52A] text-[#100C53]'
                          : holiday
                          ? 'bg-[#F58A7A]/25 text-[#F58A7A]'
                          : 'text-[#CBC5EB]'
                      }`}
                    >
                      {dateISO.slice(8, 10)}
                    </span>
                  </div>

                  {holiday && (
                    <p className="text-[11px] font-medium text-[#F58A7A] leading-snug">
                      {holiday.name}
                    </p>
                  )}
                  {!holiday && recess && (
                    <p className="text-[11px] font-medium text-[#F58A7A] leading-snug">
                      {recess.name}
                    </p>
                  )}

                  <div className="space-y-1.5 flex-1">
                    {dayLessons.length === 0 ? (
                      <p className="text-[11px] text-[#CBC5EB]/60">
                        {teaching ? 'Sem aulas marcadas' : 'Sem aula'}
                      </p>
                    ) : (
                      dayLessons.map((l) => (
                        <div
                          key={l.id}
                          className="rounded-lg px-2 py-1.5 bg-[#100C53]/80 border border-white/12 text-xs"
                        >
                          <p className="font-semibold text-[#F6C52A] tabular-nums">{l.startTime}</p>
                          <p className="text-white truncate">{l.studentName}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day Detail Modal */}
      <Modal
        open={Boolean(selectedDate)}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? `${formatDateBR(selectedDate)}` : ''}
        subtitle={
          selectedDayInfo
            ? `${selectedDayInfo.wdLabel} · ${
                selectedDayInfo.holiday
                  ? selectedDayInfo.holiday.name
                  : selectedDayInfo.recess
                  ? selectedDayInfo.recess.name
                  : selectedDayInfo.teaching
                  ? 'Dia letivo regular'
                  : 'Sem aulas regulares'
              }`
            : ''
        }
      >
        {selectedDate && selectedDayInfo && (
          <div className="space-y-4">
            {selectedDayInfo.holiday && (
              <div
                className={`rounded-xl p-3 bg-[#F58A7A]/15 text-xs text-[#F58A7A] ${
                  selectedDayInfo.holiday.dashed
                    ? 'border-2 border-dashed border-[#F58A7A]'
                    : 'border border-[#F58A7A]/40'
                }`}
              >
                <strong>Feriado / Recesso:</strong> {selectedDayInfo.holiday.name}
                {selectedDayInfo.holiday.partialUntil && (
                  <span> · Liberação após {selectedDayInfo.holiday.partialUntil}</span>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-base text-white font-sans font-semibold not-italic">
                  Aulas do dia ({selectedDayInfo.dayLessons.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setQuickAddOpen((v) => !v)}
                  className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl bg-[#F6C52A] text-[#100C53] text-xs font-semibold hover:brightness-105 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Agendar aula
                </button>
              </div>

              {selectedDayInfo.dayLessons.length === 0 ? (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 text-center text-xs text-[#CBC5EB]">
                  Nenhuma aula cadastrada para esta data.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDayInfo.dayLessons.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl bg-white/[0.06] border border-white/12 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-[#F6C52A] tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {l.startTime} · {l.durationMinutes} min
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize text-[#CBC5EB]">{l.status}</span>
                        </div>
                        <p className="text-sm font-semibold text-white truncate">
                          {l.studentName}
                        </p>
                        {l.topic && (
                          <p className="text-xs text-[#CBC5EB] truncate">{l.topic}</p>
                        )}
                      </div>
                      {l.meetingLink && (
                        <a
                          href={l.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F6C52A]/15 text-[#F6C52A] hover:bg-[#F6C52A]/25 shrink-0"
                          title="Abrir link da aula"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {quickAddOpen && (
              <form
                onSubmit={handleQuickAddLesson}
                className="rounded-2xl bg-white/[0.05] border border-white/15 p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-[#F6C52A]">
                  Nova aula em {formatDateBR(selectedDate)}
                </p>
                {students.length === 0 ? (
                  <div className="text-xs text-[#CBC5EB] space-y-2">
                    <p>Cadastre um aluno ou turma antes de agendar aulas.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(null);
                        onNavigate('alunos');
                      }}
                      className="underline text-[#F6C52A] cursor-pointer"
                    >
                      Ir para Alunos e Turmas
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs text-[#CBC5EB]">Aluno ou turma</label>
                      <select
                        value={newLessonStudentId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setNewLessonStudentId(id);
                          const found = students.find((s) => s.id === id);
                          if (found) {
                            setNewLessonTime(found.defaultStartTime || '19:00');
                            setNewLessonDuration(found.defaultDuration || 60);
                          }
                        }}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
                      >
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.type === 'turma' ? 'Turma' : 'Aluno'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-[#CBC5EB]">Horário</label>
                        <input
                          type="time"
                          required
                          value={newLessonTime}
                          onChange={(e) => setNewLessonTime(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#CBC5EB]">Duração (min)</label>
                        <input
                          type="number"
                          min={15}
                          max={240}
                          required
                          value={newLessonDuration}
                          onChange={(e) => setNewLessonDuration(Number(e.target.value))}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#CBC5EB]">Tema / Conteúdo</label>
                      <input
                        type="text"
                        placeholder="Ex: Reuniões executivas"
                        value={newLessonTopic}
                        onChange={(e) => setNewLessonTopic(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[44px] rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer"
                    >
                      Salvar aula
                    </button>
                  </>
                )}
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedDate(null);
                onNavigate('agenda');
              }}
              className="w-full min-h-[44px] rounded-xl border border-white/15 text-xs font-medium text-[#CBC5EB] hover:text-white hover:bg-white/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              Gerenciar na Agenda completa
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
