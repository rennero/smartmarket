export type PersonaRole = 'Admin' | 'Kasir' | 'Owner';

export interface RoleConfig {
  role: PersonaRole;
  label: string;
  shortDesc: string;
  accessSummary: string;
  defaultRoute: string;
  allowedPrefixes: string[];
  canManageProducts: boolean;
  canRestock: boolean;
  showStockNotifications: boolean;
}

export const ROLE_CONFIGS: Record<PersonaRole, RoleConfig> = {
  Admin: {
    role: 'Admin',
    label: 'Admin',
    shortDesc: 'Katalog, pemasok, & operasional',
    accessSummary:
      'Katalog Produk, Kategori, Inventory, Pembelian, Pemasok, Pelanggan, Members, Kasir, dan Pengaturan',
    defaultRoute: '/products',
    allowedPrefixes: [
      '/products',
      '/categories',
      '/inventory',
      '/purchases',
      '/suppliers',
      '/customers',
      '/members',
      '/cashiers',
      '/settings',
    ],
    canManageProducts: true,
    canRestock: true,
    showStockNotifications: true,
  },
  Kasir: {
    role: 'Kasir',
    label: 'Kasir',
    shortDesc: 'Transaksi POS & cek produk',
    accessSummary: 'Point of Sale (POS), Riwayat & Struk Penjualan, serta Cek Produk (Read-Only)',
    defaultRoute: '/pos',
    allowedPrefixes: ['/pos', '/sales', '/products'],
    canManageProducts: false,
    canRestock: false,
    showStockNotifications: false,
  },
  Owner: {
    role: 'Owner',
    label: 'Owner',
    shortDesc: 'Omzet, stok, laporan & dashboard',
    accessSummary: 'Dashboard Operasional, Pemantauan Stok (Inventory), Riwayat Omzet Penjualan, dan Laporan',
    defaultRoute: '/dashboard',
    allowedPrefixes: ['/dashboard', '/inventory', '/sales', '/reports'],
    canManageProducts: false,
    canRestock: false,
    showStockNotifications: true,
  },
};

export const ALL_ROLES: PersonaRole[] = ['Owner', 'Admin', 'Kasir'];

export function canAccessPath(role: PersonaRole, pathname: string): boolean {
  if (!pathname || pathname === '/') return true;
  const config = ROLE_CONFIGS[role];
  return config.allowedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function getAllowedRolesForPath(pathname: string): PersonaRole[] {
  return ALL_ROLES.filter((role) => canAccessPath(role, pathname));
}
