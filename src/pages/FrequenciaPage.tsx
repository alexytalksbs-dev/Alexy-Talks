import React, { useMemo, useState } from 'react';
import { Award, TrendingUp } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { Student } from '../types';
import { formatDateBR } from '../utils/dateFormat';
import { Modal } from '../components/Modal';

export const FrequenciaPage: React.FC = () => {
  const { students, lessons, levelHistory, settings, promoteStudentLevel } = useAlexy();
  const [promoteTarget, setPromoteTarget] = useState<Student | null>(null);
  const [nextLevel, setNextLevel] = useState<number>(2);
  const [observation, setObservation] = useState('');

  const studentStats = useMemo(() => {
    return students.map((s) => {
      const stuLessons = lessons.filter((l) => l.studentId === s.id);
      const realized = stuLessons.filter((l) => l.status === 'realizada').length;
      const madeUp = stuLessons.filter((l) => l.status === 'reposta').length;
      const absent = stuLessons.filter((l) => l.status === 'falta').length;
      const cancelled = stuLessons.filter((l) => l.status === 'cancelada').length;
      const scheduled = stuLessons.filter((l) => l.status === 'agendada').length;
      const attended = realized + madeUp;
      const denominator = attended + absent;
      const rate = denominator > 0 ? Math.round((attended / denominator) * 100) : 100;
      const history = levelHistory.filter((h) => h.studentId === s.id);
      return {
        student: s,
        realized,
        madeUp,
        absent,
        cancelled,
        scheduled,
        attended,
        rate,
        history,
      };
    });
  }, [students, lessons, levelHistory]);

  const levelName = (num: number) =>
    settings.levels.find((l) => l.number === num)?.name || `Nível ${num}`;

  const openPromote = (s: Student) => {
    setPromoteTarget(s);
    setNextLevel(Math.min(3, s.level + 1));
    setObservation('');
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteTarget) return;
    await promoteStudentLevel(promoteTarget, nextLevel, observation);
    setPromoteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Frequência e Progresso</h1>
        <p className="text-sm text-[#CBC5EB] mt-1">
          Taxa de presença calculada pelas aulas e evolução nos 3 níveis de Business English
        </p>
      </div>

      {studentStats.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <TrendingUp className="w-10 h-10 text-[#F6C52A]/70 mx-auto" />
          <h2 className="text-xl text-white">Sem alunos cadastrados</h2>
          <p className="text-sm text-[#CBC5EB]">
            Cadastre seus alunos e registre as aulas na Agenda para acompanhar a frequência.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {studentStats.map(({ student, realized, madeUp, absent, scheduled, rate, history }) => (
            <div key={student.id} className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#CBC5EB]">
                    {student.type === 'turma' ? 'Turma' : 'Aluno'} · Início{' '}
                    {formatDateBR(student.startDate)}
                  </p>
                  <h2 className="text-xl text-white truncate">{student.name}</h2>
                  <p className="text-xs font-semibold text-[#F6C52A] mt-0.5">
                    {levelName(student.level)}
                  </p>
                </div>

                <div className="text-right shrink-0 tabular-nums">
                  <p
                    className={`text-2xl font-bold ${
                      rate >= 80 ? 'text-[#F6C52A]' : 'text-[#F58A7A]'
                    }`}
                  >
                    {rate}%
                  </p>
                  <p className="text-[11px] text-[#CBC5EB]">Presença</p>
                </div>
              </div>

              {/* 3-level Progress Bar */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-2 rounded-full ${
                        student.level >= lvl ? 'bg-[#F6C52A]' : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#CBC5EB]">
                  <span>Nível 1</span>
                  <span>Nível 2</span>
                  <span className={student.level === 3 ? 'text-[#F6C52A] font-semibold' : ''}>
                    Avançado
                  </span>
                </div>
              </div>

              {/* Attendance Breakdown */}
              <div className="grid grid-cols-4 gap-2 text-center tabular-nums pt-1">
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <p className="text-base font-bold text-white">{realized}</p>
                  <p className="text-[11px] text-[#CBC5EB]">Realizadas</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <p className="text-base font-bold text-[#F6C52A]">{madeUp}</p>
                  <p className="text-[11px] text-[#CBC5EB]">Repostas</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <p className="text-base font-bold text-[#F58A7A]">{absent}</p>
                  <p className="text-[11px] text-[#CBC5EB]">Faltas</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <p className="text-base font-bold text-[#CBC5EB]">{scheduled}</p>
                  <p className="text-[11px] text-[#CBC5EB]">Agendadas</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                <span className="text-xs text-[#CBC5EB] truncate">
                  {history.length > 0
                    ? `Último avanço: ${formatDateBR(history[0].date)} (Nível ${history[0].toLevel})`
                    : 'Sem registros de mudança de nível'}
                </span>
                <button
                  type="button"
                  onClick={() => openPromote(student)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white/[0.08] hover:bg-[#F6C52A] hover:text-[#100C53] text-xs font-semibold text-[#F6C52A] transition cursor-pointer shrink-0"
                >
                  <Award className="w-4 h-4" />
                  Atualizar nível
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(promoteTarget)}
        onClose={() => setPromoteTarget(null)}
        title="Registrar Evolução de Nível"
        subtitle={promoteTarget?.name}
      >
        <form onSubmit={handlePromote} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Novo nível (3 níveis)</label>
            <select
              value={nextLevel}
              onChange={(e) => setNextLevel(Number(e.target.value))}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
            >
              {settings.levels.map((l) => (
                <option key={l.number} value={l.number}>
                  {l.number} — {l.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Observação pedagógica</label>
            <textarea
              rows={3}
              maxLength={500}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Marcos alcançados, fluência em reuniões, vocabulário..."
              className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setPromoteTarget(null)}
              className="min-h-[44px] px-4 rounded-xl border border-white/20 text-sm text-[#CBC5EB] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Salvar evolução
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
