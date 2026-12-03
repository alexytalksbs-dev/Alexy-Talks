import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Image, LogOut, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { HolidayItem, LevelDefinition, RecessItem } from '../types';
import {
  DEFAULT_2027_HOLIDAYS,
  DEFAULT_2027_RECESSES,
  DEFAULT_LEVELS,
} from '../utils/calendar2027';
import { formatDateBR } from '../utils/dateFormat';

export const ConfiguracoesPage: React.FC = () => {
  const {
    user,
    switchGoogleAccount,
    logout,
    settings,
    saveSettings,
    hasSampleData,
    clearSampleData,
    reloadSampleData,
    customLogoUrl,
    setCustomLogoUrl,
    notify,
  } = useAlexy();

  const [holidays, setHolidays] = useState<HolidayItem[]>(settings.holidays);
  const [recesses, setRecesses] = useState<RecessItem[]>(settings.recesses);
  const [levels, setLevels] = useState<LevelDefinition[]>(settings.levels);
  const [defaultHourlyRate, setDefaultHourlyRate] = useState(settings.defaultHourlyRate);
  const [defaultMonthlyRate, setDefaultMonthlyRate] = useState(settings.defaultMonthlyRate);
  const [defaultDuration, setDefaultDuration] = useState(settings.defaultDuration);
  const [pixKey, setPixKey] = useState(settings.pixKey);

  // Add holiday fields
  const [hDate, setHDate] = useState('2027-06-15');
  const [hName, setHName] = useState('');
  const [hDashed, setHDashed] = useState(false);

  // Add recess fields
  const [rStart, setRStart] = useState('2027-07-12');
  const [rEnd, setREnd] = useState('2027-07-16');
  const [rName, setRName] = useState('');

  useEffect(() => {
    setHolidays(settings.holidays);
    setRecesses(settings.recesses);
    setLevels(settings.levels);
    setDefaultHourlyRate(settings.defaultHourlyRate);
    setDefaultMonthlyRate(settings.defaultMonthlyRate);
    setDefaultDuration(settings.defaultDuration);
    setPixKey(settings.pixKey);
  }, [settings]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings({
      holidays,
      recesses,
      levels,
      defaultHourlyRate: Number(defaultHourlyRate) || 0,
      defaultMonthlyRate: Number(defaultMonthlyRate) || 0,
      defaultDuration: Number(defaultDuration) || 60,
      pixKey,
      sampleSeeded: settings.sampleSeeded,
    });
  };

  const addHoliday = () => {
    if (!hDate || !hName.trim()) return;
    const item: HolidayItem = {
      id: `h-${Date.now()}`,
      date: hDate,
      name: hName.trim(),
      dashed: hDashed,
      partialUntil: '',
      type: 'facultativo',
    };
    setHolidays((prev) => [...prev, item].sort((a, b) => a.date.localeCompare(b.date)));
    setHName('');
    setHDashed(false);
  };

  const addRecess = () => {
    if (!rStart || !rEnd || !rName.trim()) return;
    const item: RecessItem = {
      id: `r-${Date.now()}`,
      startDate: rStart,
      endDate: rEnd,
      name: rName.trim(),
    };
    setRecesses((prev) => [...prev, item].sort((a, b) => a.startDate.localeCompare(b.startDate)));
    setRName('');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomLogoUrl(reader.result);
        notify('Arquivo de logo aplicado sem redesenho!', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-[#F6C52A]">Configurações</h1>
          <p className="text-sm text-[#CBC5EB] mt-1">
            Feriados, recessos, valores padrão, níveis e identidade
          </p>
        </div>
        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 cursor-pointer self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          Salvar configurações
        </button>
      </div>

      {/* Valores & Pix */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <h2 className="text-xl text-[#F6C52A]">Valores Padrão e Cobrança</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Valor mensal padrão (R$)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={defaultMonthlyRate}
              onChange={(e) => setDefaultMonthlyRate(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Valor por aula padrão (R$)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={defaultHourlyRate}
              onChange={(e) => setDefaultHourlyRate(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#CBC5EB]">Duração padrão (min)</label>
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
            <label className="text-xs text-[#CBC5EB]">Chave Pix (para lembretes)</label>
            <input
              type="text"
              maxLength={150}
              value={pixKey}
              onChange={(e) => setPixKey(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white"
            />
          </div>
        </div>
      </section>

      {/* Níveis (3 níveis) */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl text-[#F6C52A]">Níveis de Ensino (3 níveis)</h2>
          <button
            type="button"
            onClick={() => setLevels(DEFAULT_LEVELS)}
            className="text-xs text-[#CBC5EB] hover:text-white underline cursor-pointer"
          >
            Restaurar padrão
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {levels.map((lvl, idx) => (
            <div key={lvl.number} className="rounded-xl bg-white/[0.05] border border-white/12 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-[#F6C52A]">Nível {lvl.number}</p>
              <input
                type="text"
                value={lvl.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setLevels((prev) => prev.map((x, i) => (i === idx ? { ...x, name: val } : x)));
                }}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#100C53] border border-white/20 text-sm text-white"
              />
              <textarea
                rows={2}
                value={lvl.description}
                onChange={(e) => {
                  const val = e.target.value;
                  setLevels((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, description: val } : x))
                  );
                }}
                className="w-full p-2.5 rounded-lg bg-[#100C53] border border-white/20 text-xs text-[#CBC5EB]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Feriados & Recessos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-[#F6C52A]">Feriados 2027 ({holidays.length})</h2>
            <button
              type="button"
              onClick={() => setHolidays(DEFAULT_2027_HOLIDAYS)}
              className="text-xs text-[#CBC5EB] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Padrão 2027
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="date"
              value={hDate}
              onChange={(e) => setHDate(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white tabular-nums"
            />
            <input
              type="text"
              placeholder="Nome do feriado"
              value={hName}
              onChange={(e) => setHName(e.target.value)}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white"
            />
            <label className="flex items-center gap-1.5 text-xs text-[#CBC5EB] px-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hDashed}
                onChange={(e) => setHDashed(e.target.checked)}
                className="accent-[#F58A7A]"
              />
              Tracejado
            </label>
            <button
              type="button"
              onClick={addHoliday}
              className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#F6C52A] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {holidays.map((h) => (
              <div
                key={h.id}
                className={`rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-[#F58A7A]/10 ${
                  h.dashed
                    ? 'border-2 border-dashed border-[#F58A7A]/70'
                    : 'border border-[#F58A7A]/30'
                }`}
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#F58A7A] tabular-nums">
                    {formatDateBR(h.date)}
                  </span>
                  <span className="text-white ml-2">{h.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHolidays((prev) => prev.filter((x) => x.id !== h.id))}
                  aria-label={`Remover ${h.name}`}
                  className="text-[#F58A7A] hover:text-white p-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-[#F6C52A]">Recessos ({recesses.length})</h2>
            <button
              type="button"
              onClick={() => setRecesses(DEFAULT_2027_RECESSES)}
              className="text-xs text-[#CBC5EB] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Padrão 2027
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <input
              type="date"
              value={rStart}
              onChange={(e) => setRStart(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white tabular-nums"
            />
            <input
              type="date"
              value={rEnd}
              onChange={(e) => setREnd(e.target.value)}
              className="min-h-[42px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white tabular-nums"
            />
            <div className="col-span-2 sm:col-span-1 flex gap-2">
              <input
                type="text"
                placeholder="Nome do recesso"
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white"
              />
              <button
                type="button"
                onClick={addRecess}
                className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#F6C52A] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {recesses.map((r) => (
              <div
                key={r.id}
                className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-white/[0.05] border border-white/12"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#F58A7A] tabular-nums">
                    {formatDateBR(r.startDate)} – {formatDateBR(r.endDate)}
                  </span>
                  <span className="text-white ml-2">{r.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRecesses((prev) => prev.filter((x) => x.id !== r.id))}
                  aria-label={`Remover ${r.name}`}
                  className="text-[#F58A7A] hover:text-white p-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Logo File & Sample Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-xl text-[#F6C52A]">Arquivo de Logo</h2>
          <p className="text-xs text-[#CBC5EB]">
            Envie seu arquivo oficial de logo (PNG, SVG ou WebP) para exibi-lo exatamente como desenhado, sem alterações.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer">
              <Image className="w-4 h-4 text-[#F6C52A]" />
              Escolher arquivo de logo
              <input
                type="file"
                accept="image/png,image/svg+xml,image/webp,image/jpeg"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {customLogoUrl && (
              <button
                type="button"
                onClick={() => setCustomLogoUrl(null)}
                className="min-h-[42px] px-3.5 rounded-xl border border-[#F58A7A]/40 text-xs text-[#F58A7A] hover:bg-[#F58A7A]/15 cursor-pointer"
              >
                Usar emblema padrão
              </button>
            )}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-xl text-[#F6C52A]">Dados de Exemplo</h2>
          <p className="text-xs text-[#CBC5EB]">
            {hasSampleData
              ? 'Há registros de exemplo carregados no seu banco para demonstração.'
              : 'Nenhum dado de exemplo ativo no momento.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {hasSampleData ? (
              <button
                type="button"
                onClick={clearSampleData}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#F58A7A] text-[#100C53] text-xs font-semibold hover:brightness-105 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Apagar todos os dados de exemplo
              </button>
            ) : (
              <button
                type="button"
                onClick={reloadSampleData}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl border border-white/20 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#F6C52A]" />
                Carregar dados de exemplo
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Conta Google e Acesso */}
      <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl text-[#F6C52A]">Conta Google e Acesso</h2>
          <p className="text-xs text-[#CBC5EB]">
            Conectado atualmente como <strong className="text-white">{user?.email}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={switchGoogleAccount}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#F6C52A] text-[#100C53] text-xs font-semibold hover:brightness-105 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Trocar conta Google
          </button>
          <button
            type="button"
            onClick={logout}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl border border-white/20 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#F58A7A]" />
            Sair da conta
          </button>
        </div>
      </section>
    </form>
  );
};
