'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, BarChart3, Lock, Package, ShoppingCart } from 'lucide-react';
import { ALL_ROLES, PersonaRole, ROLE_CONFIGS } from '@/lib/roles';
import { useSmartMart } from '@/context/SmartMartContext';
import { RoleVerificationModal } from '@/components/layout/RoleVerificationModal';

const ROLE_ICONS: Record<PersonaRole, React.ComponentType<{ className?: string }>> = {
  Owner: BarChart3,
  Admin: Package,
  Kasir: ShoppingCart,
};

export function RoleEntryGate() {
  const router = useRouter();
  const {
    activePersona,
    isPersonaHydrated,
    isRoleAuthenticated,
    setActivePersona,
    showToast,
  } = useSmartMart();

  const [selectedRole, setSelectedRole] = useState<PersonaRole | null>(null);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    if (isPersonaHydrated && isRoleAuthenticated && !hasRedirectedRef.current) {
      hasRedirectedRef.current = true;
      router.replace(ROLE_CONFIGS[activePersona].defaultRoute);
    }
  }, [activePersona, isPersonaHydrated, isRoleAuthenticated, router]);

  const handleVerified = (role: PersonaRole) => {
    hasRedirectedRef.current = true;
    setActivePersona(role);
    const config = ROLE_CONFIGS[role];
    setSelectedRole(null);
    showToast(`Berhasil masuk sebagai ${config.label} (${config.shortDesc}).`, 'success');
    router.replace(config.defaultRoute);
  };

  if (isPersonaHydrated && isRoleAuthenticated) {
    return <div className="min-h-screen bg-slate-50" />;
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6">
      {/* Subtle emerald ambient accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-50/90 via-emerald-50/30 to-transparent"
      />

      <div className="relative z-10 w-full max-w-3xl">
        {/* Brand Header */}
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/images/smartmart-logo.svg"
            alt="SmartMart Logo"
            width={56}
            height={56}
            priority
            className="mb-3.5 h-14 w-14 rounded-2xl shadow-sm"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Smart<span className="text-emerald-600">Mart</span>
          </h1>
        </div>

        {/* Role Selection Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {ALL_ROLES.map((role) => {
            const config = ROLE_CONFIGS[role];
            const Icon = ROLE_ICONS[role];

            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className="group flex flex-col items-center rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 cursor-pointer"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>

                <h3 className="text-base font-bold text-slate-900">{config.label}</h3>

                <span className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Masuk {config.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <RoleVerificationModal
        targetRole={selectedRole}
        onClose={() => setSelectedRole(null)}
        onVerified={handleVerified}
      />
    </div>
  );
}
