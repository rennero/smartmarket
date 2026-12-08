'use client';

import React, { useState } from 'react';
import { Save, Store } from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function SettingsPage() {
  const { settings, updateSettings } = useSmartMart();

  const [form, setForm] = useState(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader
          title="Identitas Supermarket & Struk"
          subtitle="Pengaturan identitas supermarket dan footer struk POS (konfigurasi frontend)"
          action={
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Store className="h-5 w-5" />
            </div>
          }
        />
        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Supermarket
              </label>
              <input
                type="text"
                value={form.nama_toko}
                onChange={(e) => setForm({ ...form, nama_toko: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Slogan Toko
              </label>
              <input
                type="text"
                value={form.slogan}
                onChange={(e) => setForm({ ...form, slogan: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nomor Telepon Toko
              </label>
              <input
                type="text"
                value={form.no_telepon_toko}
                onChange={(e) => setForm({ ...form, no_telepon_toko: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Resmi
              </label>
              <input
                type="email"
                value={form.email_toko}
                onChange={(e) => setForm({ ...form, email_toko: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Alamat Supermarket
            </label>
            <input
              type="text"
              value={form.alamat_toko}
              onChange={(e) => setForm({ ...form, alamat_toko: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Catatan Footer Struk POS
            </label>
            <textarea
              rows={2}
              value={form.catatan_struk}
              onChange={(e) => setForm({ ...form, catatan_struk: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit">
              <Save className="h-4 w-4" />
              Simpan Pengaturan Tampilan
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
