import React, { useState } from 'react';
import { AuthAndDataProvider, useAlexy } from './context/AuthAndDataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { Layout } from './components/Layout';
import { PageId } from './types';
import { PainelPage } from './pages/PainelPage';
import { CalendarioPage } from './pages/CalendarioPage';
import { AgendaPage } from './pages/AgendaPage';
import { AlunosPage } from './pages/AlunosPage';
import { ReposicoesPage } from './pages/ReposicoesPage';
import { AnotacoesPage } from './pages/AnotacoesPage';
import { FinanceiroPage } from './pages/FinanceiroPage';
import { FrequenciaPage } from './pages/FrequenciaPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage';
import { AlexyLogo } from './components/AlexyLogo';

const AppContent: React.FC = () => {
  const { authReady, isAuthorized, dataLoading, customLogoUrl } = useAlexy();
  const [activePage, setActivePage] = useState<PageId>('painel');

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
        <AlexyLogo customLogoUrl={customLogoUrl} size="lg" />
        <p className="text-sm text-[#CBC5EB]">Conectando ao Alexy Talks...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return <LoginScreen />;
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {dataLoading ? (
        <div className="space-y-4">
          <div className="h-8 w-56 rounded-xl bg-white/10 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-36 rounded-2xl bg-white/[0.06] animate-pulse" />
            <div className="h-36 rounded-2xl bg-white/[0.06] animate-pulse" />
            <div className="h-36 rounded-2xl bg-white/[0.06] animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          {activePage === 'painel' && <PainelPage onNavigate={setActivePage} />}
          {activePage === 'calendario' && <CalendarioPage onNavigate={setActivePage} />}
          {activePage === 'agenda' && <AgendaPage onNavigate={setActivePage} />}
          {activePage === 'alunos' && <AlunosPage />}
          {activePage === 'reposicoes' && <ReposicoesPage />}
          {activePage === 'anotacoes' && <AnotacoesPage />}
          {activePage === 'financeiro' && <FinanceiroPage />}
          {activePage === 'frequencia' && <FrequenciaPage />}
          {activePage === 'configuracoes' && <ConfiguracoesPage />}
        </>
      )}
    </Layout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthAndDataProvider>
        <AppContent />
      </AuthAndDataProvider>
    </ErrorBoundary>
  );
}
