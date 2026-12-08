import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { SmartMartProvider } from '@/context/SmartMartContext';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'SmartMart — Supermarket Information System',
  description:
    'Sistem informasi manajemen supermarket berbasis web untuk pengelolaan produk, kategori, stok, pembelian, kasir, dan Point of Sale.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <SmartMartProvider>
          <AppShell>{children}</AppShell>
        </SmartMartProvider>
      </body>
    </html>
  );
}
