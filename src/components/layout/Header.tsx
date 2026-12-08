'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Award,
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Package,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { ALL_ROLES, canAccessPath, PersonaRole, ROLE_CONFIGS } from '@/lib/roles';
import { formatMemberId, normalizePhoneNumber } from '@/lib/membership';
import { cn, formatRupiah, getStockStatus } from '@/lib/utils';

const routeMetadata: Record<string, { title: string; breadcrumb: string }> = {
  '/dashboard': { title: 'Dashboard Operasional', breadcrumb: 'Ringkasan Omzet & Stok' },
  '/products': { title: 'Products', breadcrumb: 'Manajemen Produk' },
  '/categories': { title: 'Categories', breadcrumb: 'Manajemen Kategori' },
  '/inventory': { title: 'Inventory', breadcrumb: 'Pemantauan Stok' },
  '/purchases': { title: 'Purchases', breadcrumb: 'Pembelian Barang' },
  '/suppliers': { title: 'Suppliers', breadcrumb: 'Manajemen Pemasok' },
  '/customers': { title: 'Customers', breadcrumb: 'Manajemen Pelanggan' },
  '/members': { title: 'Members', breadcrumb: 'Manajemen Membership Pelanggan' },
  '/cashiers': { title: 'Cashiers', breadcrumb: 'Manajemen Kasir' },
  '/pos': { title: 'Point of Sale', breadcrumb: 'Kasir & Transaksi' },
  '/sales': { title: 'Sales History', breadcrumb: 'Riwayat Penjualan' },
  '/reports': { title: 'Reports', breadcrumb: 'Laporan Supermarket' },
  '/settings': { title: 'Settings', breadcrumb: 'Pengaturan Sistem' },
};

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    products,
    suppliers,
    customers,
    members,
    sales,
    purchases,
    activePersona,
    setActivePersona,
    settings,
    showToast,
  } = useSmartMart();

  const roleConfig = ROLE_CONFIGS[activePersona];

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(e.target as Node)) {
        setMobileSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentRoute = useMemo(() => {
    if (pathname.startsWith('/sales/') && pathname.length > '/sales/'.length) {
      const id = Number(pathname.split('/')[2]);
      const sale = sales.find((s) => s.id_penjualan === id);
      return {
        title: sale ? sale.no_struk : 'Detail Transaksi',
        breadcrumb: 'Rincian Penjualan',
        parent: { title: 'Sales History', href: '/sales' },
      };
    }
    if (pathname.startsWith('/purchases/') && pathname.length > '/purchases/'.length) {
      const id = Number(pathname.split('/')[2]);
      const pur = purchases.find((p) => p.id_pembelian === id);
      return {
        title: pur ? pur.no_faktur : 'Detail Pembelian',
        breadcrumb: 'Rincian Pembelian',
        parent: { title: 'Purchases', href: '/purchases' },
      };
    }
    if (pathname.startsWith('/members/') && pathname.length > '/members/'.length) {
      const id = Number(pathname.split('/')[2]);
      const mem = members.find((m) => m.id_pelanggan === id);
      return {
        title: mem ? mem.nama_pelanggan : 'Detail Member',
        breadcrumb: mem ? formatMemberId(mem.id_pelanggan) : 'Informasi Membership',
        parent: { title: 'Members', href: '/members' },
      };
    }
    if (pathname === '/products' && activePersona === 'Kasir') {
      return {
        title: 'Cek Produk',
        breadcrumb: 'Informasi Harga & Stok Produk',
        parent: null,
      };
    }
    if (pathname === '/sales' && activePersona === 'Owner') {
      return {
        title: 'Omzet & Penjualan',
        breadcrumb: 'Riwayat Pendapatan Transaksi',
        parent: null,
      };
    }
    const matchedKey = Object.keys(routeMetadata).find(
      (key) => pathname === key || pathname.startsWith(`${key}/`)
    );
    return matchedKey
      ? { ...routeMetadata[matchedKey], parent: null }
      : { title: 'SmartMart', breadcrumb: 'Supermarket Information System', parent: null };
  }, [activePersona, members, pathname, purchases, sales]);

  const stockAlerts = useMemo(() => {
    return products
      .filter((p) => p.status_aktif)
      .map((p) => ({
        product: p,
        status: getStockStatus(p.jumlah_stok, p.stok_minimum),
      }))
      .filter((item) => item.status !== 'Tersedia')
      .sort((a, b) => a.product.jumlah_stok - b.product.jumlah_stok);
  }, [products]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const matches: Array<{
      id: string;
      label: string;
      sub: string;
      href: string;
      kind: 'Produk' | 'Pemasok' | 'Pelanggan' | 'Member' | 'Struk' | 'Faktur';
    }> = [];

    const productTargetHref = canAccessPath(activePersona, '/products')
      ? '/products'
      : '/inventory';

    for (const p of products) {
      if (
        p.nama_produk.toLowerCase().includes(q) ||
        p.kode_produk.toLowerCase().includes(q) ||
        p.merek.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `prod-${p.id_produk}`,
          label: p.nama_produk,
          sub: `${p.kode_produk} • ${formatRupiah(p.harga_jual)} • Stok ${p.jumlah_stok}`,
          href: productTargetHref,
          kind: 'Produk',
        });
      }
    }

    if (canAccessPath(activePersona, '/suppliers')) {
      for (const s of suppliers) {
        if (
          s.nama_pemasok.toLowerCase().includes(q) ||
          s.nama_kontak.toLowerCase().includes(q)
        ) {
          matches.push({
            id: `sup-${s.id_pemasok}`,
            label: s.nama_pemasok,
            sub: `Kontak: ${s.nama_kontak}`,
            href: '/suppliers',
            kind: 'Pemasok',
          });
        }
      }
    }

    if (canAccessPath(activePersona, '/members')) {
      const qDigits = normalizePhoneNumber(q);
      for (const m of members) {
        const matchPhone =
          (m.no_telepon ?? '').toLowerCase().includes(q) ||
          (qDigits.length >= 3 &&
            m.no_telepon !== undefined &&
            normalizePhoneNumber(m.no_telepon).includes(qDigits));
        if (
          m.nama_pelanggan.toLowerCase().includes(q) ||
          formatMemberId(m.id_pelanggan).toLowerCase().includes(q) ||
          matchPhone
        ) {
          matches.push({
            id: `mem-${m.id_pelanggan}`,
            label: m.nama_pelanggan,
            sub: `${formatMemberId(m.id_pelanggan)} • ${m.no_telepon || '-'} • ${m.membership_status ?? 'Active'}`,
            href: `/members/${m.id_pelanggan}`,
            kind: 'Member',
          });
        }
      }
    }

    if (canAccessPath(activePersona, '/customers')) {
      for (const c of customers) {
        if (c.nama_pelanggan.toLowerCase().includes(q)) {
          matches.push({
            id: `cust-${c.id_pelanggan}`,
            label: c.nama_pelanggan,
            sub: c.no_telepon || 'Pelanggan terdaftar',
            href: '/customers',
            kind: 'Pelanggan',
          });
        }
      }
    }

    if (canAccessPath(activePersona, '/sales')) {
      for (const sale of sales) {
        if (sale.no_struk.toLowerCase().includes(q)) {
          matches.push({
            id: `sale-${sale.id_penjualan}`,
            label: sale.no_struk,
            sub: `${formatRupiah(sale.total_harga)} • ${sale.metode_pembayaran}`,
            href: `/sales/${sale.id_penjualan}`,
            kind: 'Struk',
          });
        }
      }
    }

    if (canAccessPath(activePersona, '/purchases')) {
      for (const pur of purchases) {
        if (pur.no_faktur.toLowerCase().includes(q)) {
          matches.push({
            id: `pur-${pur.id_pembelian}`,
            label: pur.no_faktur,
            sub: formatRupiah(pur.total_pembelian),
            href: `/purchases/${pur.id_pembelian}`,
            kind: 'Faktur',
          });
        }
      }
    }

    return matches.slice(0, 7);
  }, [activePersona, customers, members, products, purchases, sales, searchQuery, suppliers]);

  const kindIcon = {
    Produk: Package,
    Pemasok: Truck,
    Pelanggan: Users,
    Member: Award,
    Struk: ReceiptText,
    Faktur: ShoppingBag,
  };

  const navigateFromSearch = (href: string) => {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    router.push(href);
  };

  const handleSwitchPersona = (role: PersonaRole) => {
    setProfileOpen(false);
    if (role === activePersona) return;
    setActivePersona(role);
    const nextConfig = ROLE_CONFIGS[role];
    showToast(`Beralih ke akun ${nextConfig.label} (${nextConfig.shortDesc}).`, 'info');
    router.push(nextConfig.defaultRoute);
  };

  const searchDropdown = searchQuery.trim().length > 0 && (
    <div className="absolute right-0 left-0 top-11 z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {searchResults.length === 0 ? (
        <div className="px-4 py-5 text-center text-xs text-slate-500">
          Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {searchResults.map((res) => {
            const Icon = kindIcon[res.kind];
            return (
              <li key={res.id}>
                <button
                  type="button"
                  onClick={() => navigateFromSearch(res.href)}
                  className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-emerald-50/60 transition-colors cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {res.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{res.sub}</p>
                  </div>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {res.kind}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Hamburger + Title & Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden cursor-pointer"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Link
                href={roleConfig.defaultRoute}
                className="hover:text-emerald-600 transition-colors"
              >
                SmartMart
              </Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              {currentRoute.parent && (
                <>
                  <Link
                    href={currentRoute.parent.href}
                    className="hidden sm:inline hover:text-emerald-600 transition-colors"
                  >
                    {currentRoute.parent.title}
                  </Link>
                  <ChevronRight className="hidden sm:inline h-3.5 w-3.5 shrink-0" />
                </>
              )}
              <span className="truncate font-medium text-emerald-700">
                {currentRoute.title}
              </span>
            </div>
            <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg leading-tight">
              {currentRoute.title}{' '}
              <span className="hidden font-normal text-slate-400 sm:inline">
                — {currentRoute.breadcrumb}
              </span>
            </h1>
          </div>
        </div>

        {/* Right: Global Search + Mobile Search Trigger + Notifications + User Persona */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Global Search */}
          <div ref={searchRef} className="relative hidden md:block md:w-64 lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={
                activePersona === 'Kasir'
                  ? 'Cari produk atau nomor struk...'
                  : activePersona === 'Owner'
                    ? 'Cari produk stok atau nomor struk...'
                    : 'Cari produk, pemasok, faktur...'
              }
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {searchFocused && searchDropdown}
          </div>

          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 md:hidden cursor-pointer"
            aria-label="Cari cepat"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          {/* Notifications (Admin & Owner only) */}
          {roleConfig.showStockNotifications && (
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                aria-label="Notifikasi stok"
              >
                <Bell className="h-4 w-4" />
                {stockAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {stockAlerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Peringatan Stok</p>
                      <p className="text-[11px] text-slate-500">
                        {stockAlerts.length} produk perlu perhatian
                      </p>
                    </div>
                    <Link
                      href="/inventory"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      Lihat Inventory
                    </Link>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {stockAlerts.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        Semua stok produk dalam kondisi aman.
                      </p>
                    ) : (
                      stockAlerts.map(({ product, status }) => (
                        <Link
                          key={product.id_produk}
                          href={
                            roleConfig.canRestock
                              ? `/purchases?restock=${product.id_produk}`
                              : '/inventory'
                          }
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div
                            className={cn(
                              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                              status === 'Habis'
                                ? 'bg-rose-50 text-rose-600'
                                : 'bg-amber-50 text-amber-600'
                            )}
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {product.nama_produk}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Stok:{' '}
                              <span className="font-semibold text-slate-700">
                                {product.jumlah_stok} {product.satuan}
                              </span>{' '}
                              (Min: {product.stok_minimum})
                            </p>
                          </div>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                              status === 'Habis'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            )}
                          >
                            {status}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Profile / Role Access Switcher */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <User className="h-4 w-4" />
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-slate-800">Akun {activePersona}</p>
                <p className="text-[10px] text-slate-400">{settings.nama_toko}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-11 z-40 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-900">Beralih Akun Pengguna</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Setiap akun hanya dapat mengakses menu sesuai hak operasionalnya
                  </p>
                </div>
                <div className="p-1.5 space-y-1">
                  {ALL_ROLES.map((role) => {
                    const info = ROLE_CONFIGS[role];
                    const selected = activePersona === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleSwitchPersona(role)}
                        className={cn(
                          'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer',
                          selected ? 'bg-emerald-50 text-emerald-800' : 'hover:bg-slate-50'
                        )}
                      >
                        <div className="pr-2">
                          <p className="text-xs font-semibold">{info.label}</p>
                          <p className="text-[11px] text-slate-500">{info.shortDesc}</p>
                        </div>
                        {selected && (
                          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Slide-down Bar */}
      {mobileSearchOpen && (
        <div
          ref={mobileSearchRef}
          className="border-t border-slate-100 bg-white px-4 py-3 md:hidden"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari data sesuai akses akun..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            {searchDropdown}
          </div>
        </div>
      )}
    </header>
  );
}
