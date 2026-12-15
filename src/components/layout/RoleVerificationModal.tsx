'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { PersonaRole, ROLE_CONFIGS } from '@/lib/roles';

interface RoleVerificationModalProps {
  targetRole: PersonaRole | null;
  onClose: () => void;
  onVerified: (role: PersonaRole) => void;
}

function RoleVerificationForm({
  targetRole,
  onClose,
  onVerified,
}: {
  targetRole: PersonaRole;
  onClose: () => void;
  onVerified: (role: PersonaRole) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const roleConfig = ROLE_CONFIGS[targetRole];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;
    setErrorMsg('');

    const trimmed = code.trim();
    if (!trimmed) {
      setErrorMsg('Masukkan kode verifikasi 4 digit terlebih dahulu.');
      inputRef.current?.focus();
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch('/api/roles/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: targetRole, code: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.message ?? `Kode verifikasi untuk akun ${roleConfig.label} salah.`
        );
        setCode('');
        setIsVerifying(false);
        inputRef.current?.focus();
        return;
      }

      onVerified(targetRole);
    } catch {
      setErrorMsg('Gagal terhubung ke server saat memverifikasi kode.');
      setIsVerifying(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!isVerifying) onClose();
      }}
      title={`Verifikasi Akun ${roleConfig.label}`}
      subtitle={`Masukkan kode verifikasi untuk beralih ke akun ${roleConfig.label}`}
      size="sm"
      footer={
        <>
          <Button variant="outline" disabled={isVerifying} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="role-verification-form" disabled={isVerifying}>
            <ShieldCheck className="h-4 w-4" />
            {isVerifying ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
          </Button>
        </>
      }
    >
      <form id="role-verification-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-950">Akun Tujuan: {roleConfig.label}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800/90">
              {roleConfig.shortDesc}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="role-verification-code"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Kode Verifikasi (4 Digit) *
          </label>
          <div className="relative">
            <input
              ref={inputRef}
              id="role-verification-code"
              type={showCode ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              disabled={isVerifying}
              maxLength={4}
              value={code}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                setCode(digitsOnly);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="••••"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-4 text-center font-mono text-lg font-bold tracking-[0.45em] text-slate-900 placeholder:tracking-[0.35em] placeholder:text-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
            />
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => setShowCode((prev) => !prev)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer disabled:opacity-50"
              aria-label={showCode ? 'Sembunyikan kode' : 'Tampilkan kode'}
            >
              {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function RoleVerificationModal({
  targetRole,
  onClose,
  onVerified,
}: RoleVerificationModalProps) {
  if (!targetRole) return null;

  return (
    <RoleVerificationForm
      key={targetRole}
      targetRole={targetRole}
      onClose={onClose}
      onVerified={onVerified}
    />
  );
}
