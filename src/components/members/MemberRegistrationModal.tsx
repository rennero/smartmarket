'use client';

import React, { useState } from 'react';
import { AlertCircle, Award, Phone, Sparkles, User } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useSmartMart } from '@/context/SmartMartContext';
import { MemberCustomer } from '@/types';

interface MemberRegistrationModalProps {
  open: boolean;
  onClose: () => void;
  onRegistered?: (member: MemberCustomer) => void;
  initialPhoneOrName?: string;
}

function MemberRegistrationForm({
  onClose,
  onRegistered,
  initialPhoneOrName,
}: {
  onClose: () => void;
  onRegistered?: (member: MemberCustomer) => void;
  initialPhoneOrName?: string;
}) {
  const { registerMember } = useSmartMart();

  const looksLikePhone = Boolean(
    initialPhoneOrName && /^[0-9+\-\s()]+$/.test(initialPhoneOrName.trim())
  );

  const [namaPelanggan, setNamaPelanggan] = useState(
    looksLikePhone ? '' : initialPhoneOrName?.trim() ?? ''
  );
  const [noTelepon, setNoTelepon] = useState(
    looksLikePhone ? initialPhoneOrName?.trim() ?? '' : ''
  );
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const res = await registerMember({
      nama_pelanggan: namaPelanggan,
      no_telepon: noTelepon,
    });

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Gagal mendaftarkan member baru.');
      return;
    }

    onRegistered?.(res.data);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Pendaftaran Member Baru"
      subtitle="Cukup masukkan nama pelanggan dan nomor telepon aktif"
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="member-registration-form">
            <Award className="h-4 w-4" />
            Daftarkan Member
          </Button>
        </>
      }
    >
      <form id="member-registration-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-800">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="leading-relaxed">
            Member terdaftar langsung aktif dan berhak mendapat{' '}
            <span className="font-bold">diskon 10%</span> untuk transaksi dengan subtotal di atas{' '}
            <span className="font-bold">Rp200.000</span>.
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <User className="h-3.5 w-3.5 text-emerald-600" />
            Nama Pelanggan *
          </label>
          <input
            type="text"
            autoFocus
            value={namaPelanggan}
            onChange={(e) => {
              setNamaPelanggan(e.target.value);
              setErrorMsg('');
            }}
            placeholder="Contoh: Ahmad Fauzi"
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Phone className="h-3.5 w-3.5 text-emerald-600" />
            Nomor Telepon *
          </label>
          <input
            type="tel"
            value={noTelepon}
            onChange={(e) => {
              setNoTelepon(e.target.value);
              setErrorMsg('');
            }}
            placeholder="Contoh: 0812-3456-7890"
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            10–15 digit angka, tidak boleh duplikat dengan member lain.
          </p>
        </div>
      </form>
    </Modal>
  );
}

export function MemberRegistrationModal({
  open,
  onClose,
  onRegistered,
  initialPhoneOrName,
}: MemberRegistrationModalProps) {
  if (!open) return null;
  return (
    <MemberRegistrationForm
      key={initialPhoneOrName ?? 'register-member'}
      onClose={onClose}
      onRegistered={onRegistered}
      initialPhoneOrName={initialPhoneOrName}
    />
  );
}
