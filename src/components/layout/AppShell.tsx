'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { RoleEntryGate } from '@/components/layout/RoleEntryGate';
import { RoleVerificationModal } from '@/components/layout/RoleVerificationModal';
import { ToastContainer } from '@/components/ui/Toast';
import { useSmartMart } from '@/context/SmartMartContext';
import { canAccessPath, PersonaRole, ROLE_CONFIGS } from '@/lib/roles';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<PersonaRole | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const {
    activePersona,
    isPersonaHydrated,
    isRoleAuthenticated,
    isLoadingData,
    dataError,
    refreshData,
    setActivePersona,
    logoutPersona,
    showToast,
  } = useSmartMart();

  const isEntryPage = pathname === '/';
  const isReadyAndAuthed = isPersonaHydrated && isRoleAuthenticated;
  const isAllowed = canAccessPath(activePersona, pathname);
  const currentConfig = ROLE_CONFIGS[activePersona];

  useEffect(() => {
    if (isEntryPage || !isPersonaHydrated) return;

    if (!isRoleAuthenticated) {
      router.replace('/');
      return;
    }

    if (!isAllowed && pathname !== currentConfig.defaultRoute) {
      router.replace(currentConfig.defaultRoute);
    }
  }, [
    currentConfig.defaultRoute,
    isAllowed,
    isEntryPage,
    isPersonaHydrated,
    isRoleAuthenticated,
    pathname,
    router,
  ]);

  const handleRequestSwitchRole = (role: PersonaRole) => {
    if (role === activePersona) return;
    setMobileOpen(false);
    setPendingRole(role);
  };

  const handleVerifiedRoleSwitch = (role: PersonaRole) => {
    setActivePersona(role);
    const nextConfig = ROLE_CONFIGS[role];
    showToast(`Beralih ke akun ${nextConfig.label} (${nextConfig.shortDesc}).`, 'info');
    setPendingRole(null);
    router.push(nextConfig.defaultRoute);
  };

  const handleLogout = () => {
    setMobileOpen(false);
    setPendingRole(null);
    logoutPersona();
    showToast('Anda telah keluar. Pilih role untuk masuk kembali.', 'info');
    router.replace('/');
  };

  if (isEntryPage) {
    return (
      <>
        {children}
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {isReadyAndAuthed && (
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
      )}

      <div className={isReadyAndAuthed ? 'flex min-h-screen flex-col lg:pl-64' : 'hidden'}>
        {isReadyAndAuthed && (
          <Header
            onOpenMobileMenu={() => setMobileOpen(true)}
            onRequestSwitchRole={handleRequestSwitchRole}
            onLogout={handleLogout}
          />
        )}
        <main className="flex-1 p-4 sm:p-6 lg:p-7">
          {isReadyAndAuthed && dataError && (
            <div className="mx-auto mb-4 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="font-medium">{dataError}</span>
              </div>
              <button
                type="button"
                disabled={isLoadingData}
                onClick={() => void refreshData()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100/60 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={isLoadingData ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                {isLoadingData ? 'Menghubungkan...' : 'Hubungkan Ulang'}
              </button>
            </div>
          )}
          <div className={isReadyAndAuthed && isAllowed ? 'mx-auto w-full max-w-7xl' : 'hidden'}>
            {children}
          </div>
        </main>
      </div>

      {!isPersonaHydrated && (
        <div className="fixed inset-0 z-40 bg-slate-50" aria-busy="true" />
      )}

      {isPersonaHydrated && !isRoleAuthenticated && <RoleEntryGate />}

      {isReadyAndAuthed && (
        <RoleVerificationModal
          targetRole={pendingRole}
          onClose={() => setPendingRole(null)}
          onVerified={handleVerifiedRoleSwitch}
        />
      )}

      <ToastContainer />
    </div>
  );
}
