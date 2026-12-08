import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function NotFound() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <SearchX className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-emerald-600">
          404 • Halaman Tidak Ditemukan
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">
          Menu atau Halaman Tidak Tersedia
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Tautan yang Anda tuju tidak tersedia di sistem informasi SmartMart. Silakan kembali ke Dashboard utama.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/dashboard">
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
