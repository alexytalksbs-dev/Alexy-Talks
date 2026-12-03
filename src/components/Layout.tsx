import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CalendarClock,
  DollarSign,
  FileText,
  Home,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { PageId } from '../types';
import { AlexyLogo } from './AlexyLogo';

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'painel', label: 'Painel', shortLabel: 'Painel', icon: Home },
  { id: 'calendario', label: 'Calendário 2027', shortLabel: 'Calendário', icon: Calendar },
  { id: 'agenda', label: 'Agenda', shortLabel: 'Agenda', icon: CalendarClock },
  { id: 'alunos', label: 'Alunos e Turmas', shortLabel: 'Alunos', icon: Users },
  { id: 'reposicoes', label: 'Reposições', shortLabel: 'Reposições', icon: RefreshCw },
  { id: 'anotacoes', label: 'Anotações', shortLabel: 'Anotações', icon: FileText },
  { id: 'financeiro', label: 'Financeiro', shortLabel: 'Financeiro', icon: DollarSign },
  { id: 'frequencia', label: 'Frequência e Progresso', shortLabel: 'Frequência', icon: TrendingUp },
  { id: 'configuracoes', label: 'Configurações', shortLabel: 'Ajustes', icon: Settings },
];

const MOBILE_PRIMARY_TABS: PageId[] = ['painel', 'calendario', 'agenda', 'alunos'];

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ activePage, onNavigate, children }) => {
  const { user, switchGoogleAccount, logout, customLogoUrl, hasSampleData, clearSampleData, toasts } = useAlexy();
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmClearSample, setConfirmClearSample] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  const isSecondaryActive = !MOBILE_PRIMARY_TABS.includes(activePage);

  const handleClearSample = async () => {
    await clearSampleData();
    setConfirmClearSample(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#100C53]/85 backdrop-blur-xl border-r border-white/12 z-30">
        <div className="px-5 py-5 border-b border-white/12">
          <AlexyLogo customLogoUrl={customLogoUrl} size="md" />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F6C52A] text-[#100C53] font-semibold shadow-md shadow-black/20'
                    : 'text-[#CBC5EB] hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/12 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#F6C52A]/20 border border-[#F6C52A]/50 flex items-center justify-center text-xs font-bold text-[#F6C52A] shrink-0">
              AS
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">Alexy Silva</p>
              <p className="text-xs text-[#CBC5EB] truncate">{user?.email}</p>
            </div>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={switchGoogleAccount}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-[#F6C52A]/35 text-xs font-medium text-[#F6C52A] hover:bg-[#F6C52A]/12 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Trocar conta Google
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-white/15 text-xs font-medium text-[#CBC5EB] hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair da conta
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Mobile Static Top Bar (scrolls naturally to respect 15% sticky cap) */}
        <header className="lg:hidden flex items-center justify-between gap-3 px-4 py-3 border-b border-white/12 bg-[#100C53]/60 backdrop-blur-md">
          <AlexyLogo customLogoUrl={customLogoUrl} size="sm" />
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-[#CBC5EB] truncate">{activeNav.shortLabel}</span>
            <button
              type="button"
              onClick={() => onNavigate('configuracoes')}
              aria-label="Configurações"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#CBC5EB] hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Sample Data Notice Banner */}
        {hasSampleData && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div className="glass-card-soft rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#F6C52A]/35">
              <div className="text-xs sm:text-sm text-[#CBC5EB]">
                <span className="font-semibold text-[#F6C52A]">Dados de exemplo ativos:</span>{' '}
                você pode testar todas as telas livremente ou apagar os registros de exemplo quando quiser começar do zero.
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {confirmClearSample ? (
                  <>
                    <button
                      type="button"
                      onClick={handleClearSample}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#F58A7A] text-[#100C53] font-semibold text-xs hover:brightness-105 transition cursor-pointer whitespace-nowrap"
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearSample(false)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/20 text-xs text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearSample(true)}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#F58A7A]/50 text-[#F58A7A] hover:bg-[#F58A7A]/15 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Apagar dados de exemplo
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (fixed, <= 64px height) */}
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#100C53]/95 backdrop-blur-xl border-t border-white/15 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activePage === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onNavigate(tabId);
                }}
                className={`h-full flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-[#F6C52A]' : 'text-[#CBC5EB] hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`h-full flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
              isSecondaryActive || moreOpen ? 'text-[#F6C52A]' : 'text-[#CBC5EB] hover:text-white'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-none">Mais</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Mais" Drawer Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-[#100C53]/98 border-t border-white/20 rounded-t-3xl p-5 pb-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-white/25 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg text-[#F6C52A]">Módulos</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Fechar menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#CBC5EB] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((n) => !MOBILE_PRIMARY_TABS.includes(n.id)).map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMoreOpen(false);
                    }}
                    className={`min-h-[52px] flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-left text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#F6C52A] text-[#100C53] border-[#F6C52A] font-semibold'
                        : 'bg-white/[0.06] text-white border-white/12 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-white/12 space-y-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">Alexy Silva</p>
                <p className="text-[11px] text-[#CBC5EB] truncate">{user?.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    switchGoogleAccount();
                  }}
                  className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#F6C52A]/40 text-xs font-medium text-[#F6C52A] hover:bg-[#F6C52A]/12 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4 shrink-0" />
                  Trocar conta
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="min-h-[44px] px-4 rounded-xl border border-white/20 text-xs font-medium text-[#CBC5EB] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Sair
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-2xl border backdrop-blur-md ${
                t.tone === 'coral'
                  ? 'bg-[#2A1014]/95 border-[#F58A7A]/60 text-[#F58A7A]'
                  : t.tone === 'success'
                  ? 'bg-[#100C53]/95 border-[#F6C52A]/60 text-white'
                  : 'bg-[#100C53]/95 border-[#F6C52A]/60 text-[#F6C52A]'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
