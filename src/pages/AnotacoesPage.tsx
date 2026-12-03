import React, { useMemo, useState } from 'react';
import { Edit2, ExternalLink, FileText, Link2, Plus, Search, Trash2, X } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { Note } from '../types';
import { formatDateBR, getFortalezaNowParts } from '../utils/dateFormat';
import { Modal } from '../components/Modal';

export const AnotacoesPage: React.FC = () => {
  const { students, lessons, notes, saveNote, deleteNote, notify } = useAlexy();

  const [search, setSearch] = useState('');
  const [filterStudentId, setFilterStudentId] = useState('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  const [studentId, setStudentId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [date, setDate] = useState(getFortalezaNowParts().dateISO);
  const [contentGiven, setContentGiven] = useState('');
  const [vocabulary, setVocabulary] = useState('');
  const [difficulties, setDifficulties] = useState('');
  const [homework, setHomework] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [links, setLinks] = useState<string[]>([]);
  const [newLinkInput, setNewLinkInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterStudentId !== 'todos' && n.studentId !== filterStudentId) return false;
      if (!q) return true;
      return (
        n.studentName.toLowerCase().includes(q) ||
        n.contentGiven.toLowerCase().includes(q) ||
        n.vocabulary.toLowerCase().includes(q) ||
        n.difficulties.toLowerCase().includes(q) ||
        n.homework.toLowerCase().includes(q) ||
        n.nextSteps.toLowerCase().includes(q)
      );
    });
  }, [notes, filterStudentId, search]);

  const studentLessons = useMemo(
    () => lessons.filter((l) => l.studentId === studentId),
    [lessons, studentId]
  );

  const openNew = () => {
    if (students.length === 0) {
      notify('Cadastre um aluno ou turma antes de criar anotações.', 'coral');
      return;
    }
    setEditingNote(null);
    setStudentId(students[0].id);
    setLessonId('');
    setDate(getFortalezaNowParts().dateISO);
    setContentGiven('');
    setVocabulary('');
    setDifficulties('');
    setHomework('');
    setNextSteps('');
    setLinks([]);
    setNewLinkInput('');
    setFormOpen(true);
  };

  const openEdit = (n: Note) => {
    setEditingNote(n);
    setStudentId(n.studentId);
    setLessonId(n.lessonId);
    setDate(n.date);
    setContentGiven(n.contentGiven);
    setVocabulary(n.vocabulary);
    setDifficulties(n.difficulties);
    setHomework(n.homework);
    setNextSteps(n.nextSteps);
    setLinks(n.links || []);
    setNewLinkInput('');
    setFormOpen(true);
  };

  const addLink = () => {
    const trimmed = newLinkInput.trim();
    if (!trimmed) return;
    if (links.length >= 10) {
      notify('Máximo de 10 anexos por anotação.', 'coral');
      return;
    }
    setLinks((prev) => [...prev, trimmed]);
    setNewLinkInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    await saveNote(
      {
        studentId: stu.id,
        studentName: stu.name,
        lessonId,
        date,
        contentGiven,
        vocabulary,
        difficulties,
        homework,
        nextSteps,
        links,
        isSample: false,
      },
      editingNote?.id
    );
    setFormOpen(false);
    notify(editingNote ? 'Anotação atualizada!' : 'Anotação salva!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Anotações Pedagógicas</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            Conteúdo dado, vocabulário, dificuldades, tarefas e anexos em link
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nova anotação
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#CBC5EB] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por vocabulário, conteúdo, tarefa ou aluno..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-[#CBC5EB]/60 focus:outline-none focus:border-[#F6C52A]"
          />
        </div>

        <select
          value={filterStudentId}
          onChange={(e) => setFilterStudentId(e.target.value)}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white sm:w-64"
        >
          <option value="todos">Todos os alunos</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <FileText className="w-10 h-10 text-[#F6C52A]/70 mx-auto" />
          <h2 className="text-xl text-white">Nenhuma anotação encontrada</h2>
          <p className="text-sm text-[#CBC5EB]">
            Registre o vocabulário trabalhado, dificuldades e próximos passos de cada aula.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <article key={n.id} className="glass-card rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <p className="text-xs text-[#F6C52A] font-semibold tabular-nums">
                      {formatDateBR(n.date)}
                      {n.isSample && ' · Exemplo'}
                    </p>
                    <h3 className="text-xl text-white mt-0.5">{n.studentName}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(n)}
                      aria-label="Editar anotação"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-white hover:bg-white/15 cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      aria-label="Excluir anotação"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] text-[#F58A7A] hover:bg-[#F58A7A]/20 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {n.contentGiven && (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-[#CBC5EB]">Conteúdo dado</p>
                    <p className="text-white leading-relaxed">{n.contentGiven}</p>
                  </div>
                )}

                {n.vocabulary && (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-[#F6C52A]">Vocabulário</p>
                    <p className="text-white leading-relaxed">{n.vocabulary}</p>
                  </div>
                )}

                {n.difficulties && (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-[#F58A7A]">Dificuldades</p>
                    <p className="text-white leading-relaxed">{n.difficulties}</p>
                  </div>
                )}

                {n.homework && (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-[#CBC5EB]">Tarefa</p>
                    <p className="text-white leading-relaxed">{n.homework}</p>
                  </div>
                )}

                {n.nextSteps && (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-[#CBC5EB]">Próximos passos</p>
                    <p className="text-white leading-relaxed">{n.nextSteps}</p>
                  </div>
                )}
              </div>

              {n.links && n.links.length > 0 && (
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#CBC5EB]">Anexos em link</p>
                  <div className="flex flex-wrap gap-2">
                    {n.links.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.07] border border-white/12 text-xs text-[#F6C52A] hover:bg-white/12 max-w-full"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate max-w-[200px]">{url}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Note Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingNote ? 'Editar Anotação' : 'Nova Anotação de Aula'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Aluno ou turma *</label>
              <select
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  setLessonId('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Aula vinculada (opcional)</label>
              <select
                value={lessonId}
                onChange={(e) => {
                  const id = e.target.value;
                  setLessonId(id);
                  const found = studentLessons.find((l) => l.id === id);
                  if (found) setDate(found.date);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#100C53] border border-white/20 text-sm text-white"
              >
                <option value="">Geral do aluno</option>
                {studentLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {formatDateBR(l.date)} · {l.startTime}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Conteúdo dado</label>
            <textarea
              rows={2}
              maxLength={2000}
              value={contentGiven}
              onChange={(e) => setContentGiven(e.target.value)}
              placeholder="O que foi trabalhado na aula..."
              className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Vocabulário</label>
              <textarea
                rows={2}
                maxLength={1500}
                value={vocabulary}
                onChange={(e) => setVocabulary(e.target.value)}
                placeholder="Expressões, phrasal verbs, termos de negócios..."
                className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Dificuldades observadas</label>
              <textarea
                rows={2}
                maxLength={1500}
                value={difficulties}
                onChange={(e) => setDifficulties(e.target.value)}
                placeholder="Pronúncia, tempos verbais, fluência..."
                className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Tarefa (Homework)</label>
              <textarea
                rows={2}
                maxLength={1500}
                value={homework}
                onChange={(e) => setHomework(e.target.value)}
                placeholder="Atividade para casa..."
                className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#CBC5EB]">Próximos passos</label>
              <textarea
                rows={2}
                maxLength={1500}
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="Tema ou meta da próxima aula..."
                className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
            </div>
          </div>

          {/* Link attachments */}
          <div className="space-y-2">
            <label className="text-xs text-[#CBC5EB]">Anexos em link (Google Docs, Drive, artigos)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={newLinkInput}
                onChange={(e) => setNewLinkInput(e.target.value)}
                placeholder="https://..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
              />
              <button
                type="button"
                onClick={addLink}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-[#F6C52A]" />
                Anexar
              </button>
            </div>
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {links.map((url, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-white"
                  >
                    <span className="truncate max-w-[220px]">{url}</span>
                    <button
                      type="button"
                      onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#F58A7A] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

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
              className="min-h-[44px] px-6 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm cursor-pointer"
            >
              Salvar anotação
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
