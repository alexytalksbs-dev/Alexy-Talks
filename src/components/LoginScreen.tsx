import React from 'react';
import { ArrowLeftRight, LogOut, ShieldAlert } from 'lucide-react';
import { useAlexy } from '../context/AuthAndDataContext';
import { ALLOWED_OWNER_EMAILS } from '../lib/firebase';
import { AlexyLogo } from './AlexyLogo';

export const LoginScreen: React.FC = () => {
  const {
    user,
    isAuthorized,
    authError,
    loginWithGoogle,
    switchGoogleAccount,
    logout,
    customLogoUrl,
  } = useAlexy();

  const isWrongAccount = Boolean(user && !isAuthorized);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="glass-card rounded-3xl max-w-md w-full p-7 sm:p-9 space-y-7 shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-4">
          <AlexyLogo customLogoUrl={customLogoUrl} size="lg" showWordmark={false} />
          <div>
            <h1 className="text-3xl sm:text-4xl text-[#F6C52A] tracking-tight">
              Alexy Talks
            </h1>
            <p className="text-sm text-[#CBC5EB] mt-1.5">
              Gestão de Business English · Alexy Silva
            </p>
          </div>
        </div>

        <div className="border-t border-white/12 pt-6 space-y-4">
          {isWrongAccount ? (
            <div className="rounded-2xl bg-[#F58A7A]/15 border border-[#F58A7A]/40 p-4 space-y-3.5 text-left">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#F58A7A] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Acesso restrito ao titular
                  </p>
                  <p className="text-xs text-[#CBC5EB] leading-relaxed">
                    Você entrou como <strong className="text-white">{user?.email}</strong>, mas este espaço é exclusivo para <strong className="text-[#F6C52A]">{ALLOWED_OWNER_EMAILS.join(' ou ')}</strong>.
                  </p>
                </div>
              </div>

              {authError && (
                <div className="rounded-xl bg-[#100C53]/80 border border-[#F58A7A]/40 px-3 py-2 text-xs text-[#F58A7A]">
                  {authError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={switchGoogleAccount}
                  className="flex-1 min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#F6C52A] text-[#100C53] text-xs sm:text-sm font-semibold hover:brightness-105 transition cursor-pointer px-3"
                >
                  <ArrowLeftRight className="w-4 h-4 shrink-0" />
                  Trocar conta Google
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-medium transition cursor-pointer px-4"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Sair
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1">
                <p className="text-sm text-white font-medium">
                  Acesse seu painel docente
                </p>
                <p className="text-xs text-[#CBC5EB]">
                  Calendário 2027, agenda, alunos, reposições, anotações e financeiro sincronizados na nuvem.
                </p>
              </div>

              {authError && (
                <div className="rounded-xl bg-[#F58A7A]/15 border border-[#F58A7A]/40 px-4 py-3 text-xs text-[#F58A7A]">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={loginWithGoogle}
                className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-[#F6C52A] text-[#100C53] font-semibold text-sm hover:brightness-105 active:scale-[0.99] transition shadow-lg shadow-black/25 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#100C53"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Entrar / escolher conta Google
              </button>
            </>
          )}
        </div>

        <p className="text-center text-xs text-[#CBC5EB]/80">
          Fuso America/Fortaleza · Protegido por Firebase Auth
        </p>
      </div>
    </div>
  );
};
