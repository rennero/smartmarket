'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { cn, getStockStatus } from '@/lib/utils';
import { ALL_ROLES, canAccessPath, PersonaRole, ROLE_CONFIGS } from '@/lib/roles';
import { useSmartMart } from '@/context/SmartMartContext';

interface NavItem {
  name: string;
  kasirName?: string;
  ownerName?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: 'lowStock' | 'pos' | 'readOnly' | 'members';
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Utama',
    items: [{ name: 'Dashboard', ownerName: 'Dashboard Operasional', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Katalog & Stok',
    items: [
      { name: 'Products', kasirName: 'Cek Produk', href: '/products', icon: Package, badge: 'readOnly' },
      { name: 'Categories', href: '/categories', icon: FolderKanban },
      { name: 'Inventory', ownerName: 'Pantau Stok', href: '/inventory', icon: Boxes, badge: 'lowStock' },
    ],
  },
  {
    label: 'Pengadaan & Operasional',
    items: [
      { name: 'Purchases', href: '/purchases', icon: ShoppingBag },
      { name: 'Suppliers', href: '/suppliers', icon: Truck },
      { name: 'Customers', href: '/customers', icon: Users },
      { name: 'Members', href: '/members', icon: Award, badge: 'members' },
      { name: 'Cashiers', href: '/cashiers', icon: UserCheck },
    ],
  },
  {
    label: 'Kasir, Omzet & Laporan',
    items: [
      { name: 'Point of Sale', href: '/pos', icon: ShoppingCart, badge: 'pos' },
      { name: 'Sales History', ownerName: 'Omzet & Penjualan', href: '/sales', icon: ReceiptText },
      { name: 'Reports', ownerName: 'Laporan & Analitik', href: '/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Sistem',
    items: [{ name: 'Settings', href: '/settings', icon: Settings }],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { products, members, activePersona, setActivePersona, showToast } = useSmartMart();

  const roleConfig = ROLE_CONFIGS[activePersona];

  const alertStockCount = products.filter(
    (p) => p.status_aktif && getStockStatus(p.jumlah_stok, p.stok_minimum) !== 'Tersedia'
  ).length;
  const activeMembersCount = members.filter((m) => m.membership_status === 'Active').length;

  const visibleGroups = useMemo(() => {
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => canAccessPath(activePersona, item.href)),
      }))
      .filter((group) => group.items.length > 0);
  }, [activePersona]);

  const handleQuickSwitch = (role: PersonaRole) => {
    if (role === activePersona) return;
    setActivePersona(role);
    const nextConfig = ROLE_CONFIGS[role];
    showToast(`Beralih ke akun ${nextConfig.label} (${nextConfig.shortDesc}).`, 'info');
    router.push(nextConfig.defaultRoute);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <Link
          href={roleConfig.defaultRoute}
          onClick={onCloseMobile}
          className="flex items-center gap-3 group"
        >
          <Image
            src="/images/smartmart-logo.svg"
            alt="SmartMart Logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl shadow-xs transition-transform group-hover:scale-105"
          />
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              Smart<span className="text-emerald-600">Mart</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Supermarket System
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden cursor-pointer"
          aria-label="Tutup menu navigasi"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links (Filtered by Role) */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navigasi utama">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const displayName =
                  activePersona === 'Kasir' && item.kasirName
                    ? item.kasirName
                    : activePersona === 'Owner' && item.ownerName
                      ? item.ownerName
                      : item.name;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 shadow-2xs ring-1 ring-emerald-200/70'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={cn(
                            'h-[18px] w-[18px] shrink-0',
                            isActive ? 'text-emerald-600' : 'text-slate-400'
                          )}
                        />
                        <span className="truncate">{displayName}</span>
                      </span>
                      {item.badge === 'lowStock' && alertStockCount > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums">
                          {alertStockCount}
                        </span>
                      )}
                      {item.badge === 'pos' && (
                        <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          POS
                        </span>
                      )}
                      {item.badge === 'readOnly' && activePersona === 'Kasir' && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          Cek
                        </span>
                      )}
                      {item.badge === 'members' && activeMembersCount > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          {activeMembersCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Role Switcher & Store Info Footer */}
      <div className="shrink-0 border-t border-slate-100 p-3.5 space-y-2.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
          <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Pilih Akun Akses
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-white p-1 border border-slate-200/70">
            {ALL_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleQuickSwitch(role)}
                className={cn(
                  'rounded-md py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                  activePersona === role
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                {role}
              </button>
            ))}
          </div>
          <p className="mt-1.5 px-1 text-[11px] text-slate-500 leading-snug">
            {roleConfig.shortDesc}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-slate-200/90 lg:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
