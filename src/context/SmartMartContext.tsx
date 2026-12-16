'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  initialCustomerMemberships,
  initialStoreSettings,
} from '@/data/dummy';
import {
  CustomerMembershipMeta,
  Kasir,
  Kategori,
  MemberCustomer,
  MembershipStatus,
  MetodePembayaran,
  Pelanggan,
  Pemasok,
  Pembelian,
  Penjualan,
  Produk,
  PurchaseCartItem,
  PosCartItem,
  RincianPembelian,
  RincianPenjualan,
  SaleDiscountMeta,
  StoreSettings,
} from '@/types';
import {
  calculateMembershipDiscount,
  normalizePhoneNumber,
  validatePhoneNumber,
} from '@/lib/membership';
import {
  ApiCashierRow,
  ApiCategoryRow,
  ApiCustomerRow,
  ApiProductRow,
  ApiPurchaseRow,
  ApiSaleRow,
  ApiSupplierRow,
  mapApiCashier,
  mapApiCategory,
  mapApiCustomer,
  mapApiProduct,
  mapApiPurchase,
  mapApiSale,
  mapApiSupplier,
} from '@/lib/mappers';
import { ALL_ROLES, type PersonaRole } from '@/lib/roles';

export type { PersonaRole };

const ACTIVE_PERSONA_STORAGE_KEY = 'smartmart_active_persona';
const VERIFIED_PERSONA_STORAGE_KEY = 'smartmart_verified_role';
const DEFAULT_PERSONA: PersonaRole = 'Owner';

let fallbackPersona: PersonaRole = DEFAULT_PERSONA;
let fallbackVerifiedPersona: PersonaRole | null = null;
const personaListeners = new Set<() => void>();

function isValidPersonaRole(value: unknown): value is PersonaRole {
  return typeof value === 'string' && ALL_ROLES.includes(value as PersonaRole);
}

function getVerifiedPersonaClientSnapshot(): PersonaRole | null {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(VERIFIED_PERSONA_STORAGE_KEY);
      if (isValidPersonaRole(stored)) {
        fallbackVerifiedPersona = stored;
        return stored;
      }
      fallbackVerifiedPersona = null;
      return null;
    } catch {
      return fallbackVerifiedPersona;
    }
  }
  return null;
}

function getVerifiedPersonaServerSnapshot(): PersonaRole | null {
  return null;
}

function getPersonaClientSnapshot(): PersonaRole {
  if (typeof window !== 'undefined') {
    try {
      const verified = window.sessionStorage.getItem(VERIFIED_PERSONA_STORAGE_KEY);
      if (isValidPersonaRole(verified)) {
        fallbackPersona = verified;
        return verified;
      }
      const stored = window.sessionStorage.getItem(ACTIVE_PERSONA_STORAGE_KEY);
      if (isValidPersonaRole(stored)) {
        fallbackPersona = stored;
        return stored;
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }
  return fallbackPersona;
}

function getPersonaServerSnapshot(): PersonaRole {
  return DEFAULT_PERSONA;
}

function subscribePersona(listener: () => void): () => void {
  personaListeners.add(listener);
  return () => {
    personaListeners.delete(listener);
  };
}

function persistActivePersona(nextPersona: PersonaRole): void {
  if (!isValidPersonaRole(nextPersona)) return;
  fallbackPersona = nextPersona;
  fallbackVerifiedPersona = nextPersona;
  if (typeof window !== 'undefined') {
    try {
      // Hanya menyimpan key role & verifikasi; tidak pernah menyentuh key lain seperti idKasir
      window.sessionStorage.setItem(ACTIVE_PERSONA_STORAGE_KEY, nextPersona);
      window.sessionStorage.setItem(VERIFIED_PERSONA_STORAGE_KEY, nextPersona);
    } catch {
      // Abaikan jika sessionStorage dibatasi browser
    }
  }
  for (const listener of personaListeners) {
    listener();
  }
}

function clearVerifiedPersona(): void {
  fallbackVerifiedPersona = null;
  if (typeof window !== 'undefined') {
    try {
      // Hanya membersihkan sesi role; tidak menyentuh key lain seperti idKasir
      window.sessionStorage.removeItem(VERIFIED_PERSONA_STORAGE_KEY);
      window.sessionStorage.removeItem(ACTIVE_PERSONA_STORAGE_KEY);
    } catch {
      // Abaikan jika sessionStorage dibatasi browser
    }
  }
  for (const listener of personaListeners) {
    listener();
  }
}

const emptySubscribe = () => () => {};

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface CreatePurchaseInput {
  id_pemasok: number;
  no_faktur: string;
  tanggal_pembelian: string;
  keterangan?: string;
  items: PurchaseCartItem[];
}

interface CreateSaleInput {
  id_kasir: number;
  id_pelanggan: number | null;
  metode_pembayaran?: MetodePembayaran;
  jumlah_bayar: number;
  items: PosCartItem[];
}

interface SmartMartContextValue {
  categories: Kategori[];
  deletedCategories: Kategori[];
  products: Produk[];
  suppliers: Pemasok[];
  purchases: Pembelian[];
  purchaseDetails: RincianPembelian[];
  customers: Pelanggan[];
  customerMemberships: Record<number, CustomerMembershipMeta>;
  members: MemberCustomer[];
  saleDiscountMeta: Record<number, SaleDiscountMeta>;
  cashiers: Kasir[];
  cashierTransactionCounts: Record<number, number>;
  sales: Penjualan[];
  saleDetails: RincianPenjualan[];
  settings: StoreSettings;
  activePersona: PersonaRole;
  isPersonaHydrated: boolean;
  isRoleAuthenticated: boolean;
  isLoadingData: boolean;
  dataError: string | null;
  toasts: ToastItem[];
  setActivePersona: (persona: PersonaRole) => void;
  logoutPersona: () => void;
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
  refreshData: () => Promise<void>;

  // Categories
  /** Resolves category metadata by ID including soft-deleted categories for historical reports & products */
  resolveCategory: (id: number) => Kategori | undefined;
  /** Returns true if a category has been soft-deleted */
  isCategoryDeleted: (id: number) => boolean;
  addCategory: (input: Omit<Kategori, 'id_kategori'>) => Promise<ActionResult<Kategori>>;
  updateCategory: (
    id: number,
    input: Omit<Kategori, 'id_kategori'>
  ) => Promise<ActionResult<Kategori>>;
  deleteCategory: (id: number) => Promise<ActionResult>;
  restoreCategory: (id: number) => Promise<ActionResult<Kategori>>;

  // Products
  /** Resolves product metadata by ID including soft-deleted products for historical transactions & reports */
  resolveProduct: (id: number) => Produk | undefined;
  addProduct: (input: Omit<Produk, 'id_produk'>) => Promise<ActionResult<Produk>>;
  updateProduct: (
    id: number,
    input: Omit<Produk, 'id_produk'>
  ) => Promise<ActionResult<Produk>>;
  deleteProduct: (id: number) => Promise<ActionResult>;
  toggleProductStatus: (id: number) => Promise<ActionResult>;

  // Suppliers
  addSupplier: (input: Omit<Pemasok, 'id_pemasok'>) => Promise<ActionResult<Pemasok>>;
  updateSupplier: (
    id: number,
    input: Omit<Pemasok, 'id_pemasok'>
  ) => Promise<ActionResult<Pemasok>>;
  deleteSupplier: (id: number) => Promise<ActionResult>;

  // Customers
  addCustomer: (input: Omit<Pelanggan, 'id_pelanggan'>) => Promise<ActionResult<Pelanggan>>;
  updateCustomer: (
    id: number,
    input: Omit<Pelanggan, 'id_pelanggan'>
  ) => Promise<ActionResult<Pelanggan>>;
  deleteCustomer: (id: number) => Promise<ActionResult>;

  // Members (Backed by Pelanggan.isMember & tanggalDaftarMember + frontend status override)
  getCustomerMembership: (customerId: number) => CustomerMembershipMeta;
  registerMember: (input: {
    nama_pelanggan: string;
    no_telepon: string;
  }) => Promise<ActionResult<MemberCustomer>>;
  updateMember: (
    id: number,
    input: {
      nama_pelanggan: string;
      no_telepon: string;
      alamat?: string;
      membership_status: MembershipStatus;
    }
  ) => Promise<ActionResult<MemberCustomer>>;
  deleteMember: (id: number) => Promise<ActionResult>;

  // Cashiers
  refreshCashiers: () => Promise<ActionResult<Kasir[]>>;
  addCashier: (input: Omit<Kasir, 'id_kasir'>) => Promise<ActionResult<Kasir>>;
  updateCashier: (
    id: number,
    input: Omit<Kasir, 'id_kasir'>
  ) => Promise<ActionResult<Kasir>>;
  toggleCashierStatus: (id: number) => Promise<ActionResult>;
  deleteCashier: (id: number) => Promise<ActionResult>;

  // Purchases
  createPurchase: (input: CreatePurchaseInput) => Promise<ActionResult<Pembelian>>;

  // Sales (POS)
  createSale: (
    input: CreateSaleInput
  ) => Promise<ActionResult<{ sale: Penjualan; details: RincianPenjualan[] }>>;

  // Settings
  updateSettings: (next: StoreSettings) => void;
  resetDummyData: () => Promise<void>;
}

const SmartMartContext = createContext<SmartMartContextValue | null>(null);

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: string; error?: string };
    return payload.message || payload.error || fallback;
  } catch {
    return fallback;
  }
}

async function fetchJsonArray<T>(url: string, signal?: AbortSignal): Promise<T[]> {
  const res = await fetch(url, { cache: 'no-store', signal });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, `Gagal memuat data dari ${url}`));
  }
  const data = (await res.json()) as unknown;
  return Array.isArray(data) ? (data as T[]) : [];
}

interface HydratedDataset {
  categories: Kategori[];
  deletedCategories: Kategori[];
  archivedCategories: Record<number, Kategori>;
  products: Produk[];
  archivedProducts: Record<number, Produk>;
  suppliers: Pemasok[];
  customers: Pelanggan[];
  customerMemberships: Record<number, CustomerMembershipMeta>;
  cashiers: Kasir[];
  cashierTransactionCounts: Record<number, number>;
  purchases: Pembelian[];
  purchaseDetails: RincianPembelian[];
  sales: Penjualan[];
  saleDetails: RincianPenjualan[];
  saleDiscountMeta: Record<number, SaleDiscountMeta>;
  errors: string[];
}

async function fetchAllEntitiesFromApi(
  membershipStatusOverrides: Record<number, MembershipStatus>,
  signal?: AbortSignal
): Promise<HydratedDataset> {
  // Jalankan dalam 2 batch (maks. 4 koneksi paralel) agar tidak memenuhi batas 6 koneksi HTTP/1.1 browser
  // sekaligus menghindari antrean/gagal fetch pada navigasi halaman Next.js
  const [catRes, deletedCatRes, prodRes, cashRes] = await Promise.allSettled([
    fetchJsonArray<ApiCategoryRow>('/api/categories', signal),
    fetchJsonArray<ApiCategoryRow>('/api/categories?deletedOnly=true', signal),
    fetchJsonArray<ApiProductRow>('/api/products', signal),
    fetchJsonArray<ApiCashierRow>('/api/cashiers', signal),
  ]);

  const [supRes, custRes, purRes, saleRes] = await Promise.allSettled([
    fetchJsonArray<ApiSupplierRow>('/api/suppliers', signal),
    fetchJsonArray<ApiCustomerRow>('/api/customers', signal),
    fetchJsonArray<ApiPurchaseRow>('/api/purchases', signal),
    fetchJsonArray<ApiSaleRow>('/api/sales', signal),
  ]);

  const errors: string[] = [];

  const categories =
    catRes.status === 'fulfilled'
      ? catRes.value.map(mapApiCategory).filter((c) => !c.is_deleted)
      : [];
  if (catRes.status === 'rejected') errors.push('kategori');

  const deletedCategories =
    deletedCatRes.status === 'fulfilled'
      ? deletedCatRes.value.map((row) => ({ ...mapApiCategory(row), is_deleted: true }))
      : [];

  const archivedCategories: Record<number, Kategori> = {};
  for (const dc of deletedCategories) {
    archivedCategories[dc.id_kategori] = dc;
  }

  const products: Produk[] = [];
  if (prodRes.status === 'fulfilled') {
    for (const row of prodRes.value) {
      if (row.kategori) {
        const mappedCat = mapApiCategory(row.kategori);
        archivedCategories[mappedCat.id_kategori] = mappedCat;
      }
      const mappedProd = mapApiProduct(row);
      if (!mappedProd.is_deleted) {
        products.push(mappedProd);
      }
    }
  } else {
    errors.push('produk');
  }

  const archivedProducts: Record<number, Produk> = {};

  const suppliers =
    supRes.status === 'fulfilled' ? supRes.value.map(mapApiSupplier) : [];
  if (supRes.status === 'rejected') errors.push('pemasok');

  const customers: Pelanggan[] = [];
  const customerMemberships: Record<number, CustomerMembershipMeta> = {
    ...initialCustomerMemberships,
  };
  if (custRes.status === 'fulfilled') {
    for (const row of custRes.value) {
      const id = Number(row.idPelanggan);
      const mapped = mapApiCustomer(row, membershipStatusOverrides[id]);
      customers.push(mapped.customer);
      if (mapped.membership.is_member) {
        customerMemberships[id] = mapped.membership;
      }
    }
  } else {
    errors.push('pelanggan');
  }

  const cashiers: Kasir[] = [];
  const cashierTransactionCounts: Record<number, number> = {};
  if (cashRes.status === 'fulfilled') {
    for (const row of cashRes.value) {
      const mapped = mapApiCashier(row);
      cashiers.push(mapped);
      if (typeof row._count?.penjualan === 'number') {
        cashierTransactionCounts[mapped.id_kasir] = row._count.penjualan;
      }
    }
  } else {
    errors.push('kasir');
  }

  const purchases: Pembelian[] = [];
  const purchaseDetails: RincianPembelian[] = [];
  if (purRes.status === 'fulfilled') {
    for (const row of purRes.value) {
      const mapped = mapApiPurchase(row);
      purchases.push(mapped.purchase);
      purchaseDetails.push(...mapped.details);
      for (const refProd of mapped.referencedProducts) {
        archivedProducts[refProd.id_produk] = refProd;
      }
      for (const refCat of mapped.referencedCategories) {
        archivedCategories[refCat.id_kategori] = refCat;
      }
    }
  } else {
    errors.push('pembelian');
  }

  const sales: Penjualan[] = [];
  const saleDetails: RincianPenjualan[] = [];
  const saleDiscountMeta: Record<number, SaleDiscountMeta> = {};
  if (saleRes.status === 'fulfilled') {
    for (const row of saleRes.value) {
      const mapped = mapApiSale(row);
      sales.push(mapped.sale);
      saleDetails.push(...mapped.details);
      if (mapped.discountMeta) {
        saleDiscountMeta[mapped.sale.id_penjualan] = mapped.discountMeta;
      }
      for (const refProd of mapped.referencedProducts) {
        archivedProducts[refProd.id_produk] = refProd;
      }
      for (const refCat of mapped.referencedCategories) {
        archivedCategories[refCat.id_kategori] = refCat;
      }
    }
  } else {
    errors.push('penjualan');
  }

  return {
    categories,
    deletedCategories,
    archivedCategories,
    products,
    archivedProducts,
    suppliers,
    customers,
    customerMemberships,
    cashiers,
    cashierTransactionCounts,
    purchases,
    purchaseDetails,
    sales,
    saleDetails,
    saleDiscountMeta,
    errors,
  };
}

export function SmartMartProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Kategori[]>([]);
  const [deletedCategories, setDeletedCategories] = useState<Kategori[]>([]);
  const [archivedCategories, setArchivedCategories] = useState<Record<number, Kategori>>({});
  const [products, setProducts] = useState<Produk[]>([]);
  const [archivedProducts, setArchivedProducts] = useState<Record<number, Produk>>({});
  const [suppliers, setSuppliers] = useState<Pemasok[]>([]);
  const [purchases, setPurchases] = useState<Pembelian[]>([]);
  const [purchaseDetails, setPurchaseDetails] = useState<RincianPembelian[]>([]);
  const [customers, setCustomers] = useState<Pelanggan[]>([]);
  const [customerMemberships, setCustomerMemberships] = useState<
    Record<number, CustomerMembershipMeta>
  >(initialCustomerMemberships);
  const [saleDiscountMeta, setSaleDiscountMeta] = useState<Record<number, SaleDiscountMeta>>({});
  const [cashiers, setCashiers] = useState<Kasir[]>([]);
  const [cashierTransactionCounts, setCashierTransactionCounts] = useState<
    Record<number, number>
  >({});
  const [sales, setSales] = useState<Penjualan[]>([]);
  const [saleDetails, setSaleDetails] = useState<RincianPenjualan[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(initialStoreSettings);
  const activePersona = useSyncExternalStore(
    subscribePersona,
    getPersonaClientSnapshot,
    getPersonaServerSnapshot
  );
  const verifiedPersona = useSyncExternalStore(
    subscribePersona,
    getVerifiedPersonaClientSnapshot,
    getVerifiedPersonaServerSnapshot
  );
  const isPersonaHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isRoleAuthenticated = verifiedPersona !== null;
  const setActivePersona = useCallback((persona: PersonaRole) => {
    persistActivePersona(persona);
  }, []);
  const logoutPersona = useCallback(() => {
    clearVerifiedPersona();
  }, []);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Session-only override for member Active/Inactive toggle (pelanggan table stores is_member only)
  const membershipStatusOverrideRef = useRef<Record<number, MembershipStatus>>({});

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const applyHydratedDataset = useCallback((dataset: HydratedDataset) => {
    setCategories(dataset.categories);
    setDeletedCategories(dataset.deletedCategories);
    setArchivedCategories(dataset.archivedCategories);
    setProducts(dataset.products);
    setArchivedProducts(dataset.archivedProducts);
    setSuppliers(dataset.suppliers);
    setCustomers(dataset.customers);
    setCustomerMemberships(dataset.customerMemberships);
    setCashiers(dataset.cashiers);
    setCashierTransactionCounts(dataset.cashierTransactionCounts);
    setPurchases(dataset.purchases);
    setPurchaseDetails(dataset.purchaseDetails);
    setSales(dataset.sales);
    setSaleDetails(dataset.saleDetails);
    setSaleDiscountMeta(dataset.saleDiscountMeta);
    setDataError(
      dataset.errors.length >= 7
        ? 'Tidak dapat terhubung ke database MySQL (127.0.0.1:3306). Pastikan layanan MySQL di XAMPP sudah aktif, lalu klik Hubungkan Ulang.'
        : dataset.errors.length > 0
          ? `Gagal memuat sebagian data dari database (${dataset.errors.join(', ')}).`
          : null
    );
    setIsLoadingData(false);
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const dataset = await fetchAllEntitiesFromApi(
        membershipStatusOverrideRef.current
      );
      applyHydratedDataset(dataset);
    } catch {
      setDataError('Gagal terhubung ke API database MySQL.');
      setIsLoadingData(false);
    }
  }, [applyHydratedDataset]);

  useEffect(() => {
    if (!isPersonaHydrated || !isRoleAuthenticated) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    fetchAllEntitiesFromApi(
      membershipStatusOverrideRef.current,
      controller.signal
    )
      .then((dataset) => {
        if (!active) return;
        applyHydratedDataset(dataset);
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setDataError('Gagal terhubung ke API database MySQL.');
        setIsLoadingData(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [applyHydratedDataset, isPersonaHydrated, isRoleAuthenticated]);

  const categoryLookupMap = useMemo(() => {
    const map = new Map<number, Kategori>();
    for (const archived of Object.values(archivedCategories)) {
      map.set(archived.id_kategori, archived);
    }
    for (const deleted of deletedCategories) {
      map.set(deleted.id_kategori, { ...deleted, is_deleted: true });
    }
    for (const active of categories) {
      map.set(active.id_kategori, { ...active, is_deleted: false });
    }
    return map;
  }, [archivedCategories, categories, deletedCategories]);

  const activeCategoryIdSet = useMemo(
    () => new Set(categories.map((c) => c.id_kategori)),
    [categories]
  );

  const resolveCategory = useCallback(
    (id: number): Kategori | undefined => categoryLookupMap.get(id),
    [categoryLookupMap]
  );

  const isCategoryDeleted = useCallback(
    (id: number): boolean => {
      if (activeCategoryIdSet.has(id)) return false;
      const found = categoryLookupMap.get(id);
      return found ? Boolean(found.is_deleted) : true;
    },
    [activeCategoryIdSet, categoryLookupMap]
  );

  // Categories CRUD (MySQL via /api/categories — Soft Delete + Restore)
  const addCategory = useCallback(
    async (input: Omit<Kategori, 'id_kategori'>): Promise<ActionResult<Kategori>> => {
      const nama = input.nama_kategori.trim();
      if (!nama) {
        return { ok: false, error: 'Nama kategori wajib diisi.' };
      }
      const duplicate = categories.some(
        (c) => c.nama_kategori.trim().toLowerCase() === nama.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Kategori "${nama}" sudah terdaftar.` };
      }

      try {
        const res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaKategori: nama,
            deskripsi: input.deskripsi?.trim() || null,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menambahkan kategori.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCategoryRow;
        const created = mapApiCategory(row);
        setCategories((prev) =>
          [...prev, created].sort((a, b) =>
            a.nama_kategori.localeCompare(b.nama_kategori)
          )
        );
        showToast(`Kategori "${created.nama_kategori}" berhasil ditambahkan.`);
        return { ok: true, data: created };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat menambahkan kategori.' };
      }
    },
    [categories, showToast]
  );

  const updateCategory = useCallback(
    async (
      id: number,
      input: Omit<Kategori, 'id_kategori'>
    ): Promise<ActionResult<Kategori>> => {
      const nama = input.nama_kategori.trim();
      if (!nama) {
        return { ok: false, error: 'Nama kategori wajib diisi.' };
      }
      const duplicate = categories.some(
        (c) => c.id_kategori !== id && c.nama_kategori.trim().toLowerCase() === nama.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Kategori "${nama}" sudah terdaftar.` };
      }

      try {
        const res = await fetch(`/api/categories/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaKategori: nama,
            deskripsi: input.deskripsi?.trim() || null,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui kategori.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCategoryRow;
        const updated = mapApiCategory(row);
        setCategories((prev) =>
          prev
            .map((c) => (c.id_kategori === id ? updated : c))
            .sort((a, b) => a.nama_kategori.localeCompare(b.nama_kategori))
        );
        showToast(`Kategori "${updated.nama_kategori}" berhasil diperbarui.`);
        return { ok: true, data: updated };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui kategori.' };
      }
    },
    [categories, showToast]
  );

  const deleteCategory = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = categories.find((c) => c.id_kategori === id);

      try {
        const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menghapus kategori.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        setCategories((prev) => prev.filter((c) => c.id_kategori !== id));
        if (target) {
          const softDeleted: Kategori = { ...target, is_deleted: true };
          setDeletedCategories((prev) =>
            [...prev.filter((c) => c.id_kategori !== id), softDeleted].sort((a, b) =>
              a.nama_kategori.localeCompare(b.nama_kategori)
            )
          );
          setArchivedCategories((prev) => ({
            ...prev,
            [id]: softDeleted,
          }));
        }
        showToast(
          `Kategori "${target?.nama_kategori ?? ''}" berhasil dihapus dari katalog aktif.`
        );
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menghapus kategori.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [categories, showToast]
  );

  const restoreCategory = useCallback(
    async (id: number): Promise<ActionResult<Kategori>> => {
      try {
        const res = await fetch(`/api/categories/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'restore' }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memulihkan kategori.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        const payload = (await res.json()) as { category?: ApiCategoryRow };
        const fallbackTarget = deletedCategories.find((c) => c.id_kategori === id);
        const restored: Kategori = payload.category
          ? { ...mapApiCategory(payload.category), is_deleted: false }
          : fallbackTarget
            ? { ...fallbackTarget, is_deleted: false }
            : { id_kategori: id, nama_kategori: `Kategori #${id}`, is_deleted: false };

        setDeletedCategories((prev) => prev.filter((c) => c.id_kategori !== id));
        setCategories((prev) =>
          [...prev.filter((c) => c.id_kategori !== id), restored].sort((a, b) =>
            a.nama_kategori.localeCompare(b.nama_kategori)
          )
        );
        setArchivedCategories((prev) => ({
          ...prev,
          [id]: restored,
        }));
        showToast(`Kategori "${restored.nama_kategori}" berhasil dipulihkan.`);
        return { ok: true, data: restored };
      } catch {
        const error = 'Gagal terhubung ke server saat memulihkan kategori.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [deletedCategories, showToast]
  );

  // Products CRUD (MySQL via /api/products)
  const addProduct = useCallback(
    async (input: Omit<Produk, 'id_produk'>): Promise<ActionResult<Produk>> => {
      const kode = input.kode_produk.trim().toUpperCase();
      const nama = input.nama_produk.trim();
      if (!kode) return { ok: false, error: 'Kode produk wajib diisi.' };
      if (products.some((p) => p.kode_produk.trim().toUpperCase() === kode)) {
        return { ok: false, error: `Kode produk "${kode}" sudah digunakan.` };
      }
      if (!nama) return { ok: false, error: 'Nama produk wajib diisi.' };
      if (!input.id_kategori || !categories.some((c) => c.id_kategori === input.id_kategori)) {
        return { ok: false, error: 'Kategori produk wajib dipilih.' };
      }
      if (!input.satuan) return { ok: false, error: 'Satuan produk wajib dipilih.' };
      if (input.harga_jual <= 0) return { ok: false, error: 'Harga jual harus lebih dari nol.' };
      if (input.stok_minimum < 0) return { ok: false, error: 'Stok minimum tidak boleh negatif.' };
      if (input.jumlah_stok < 0) return { ok: false, error: 'Jumlah stok tidak boleh negatif.' };

      const rawImage = input.gambar_produk?.trim() || '';
      if (
        rawImage.toLowerCase().startsWith('blob:') ||
        rawImage.toLowerCase().startsWith('data:')
      ) {
        return {
          ok: false,
          error: 'Gambar harus diunggah ke server sebelum disimpan.',
        };
      }
      const persistableImage = rawImage.length > 0 ? rawImage : null;

      try {
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idKategori: input.id_kategori,
            kodeProduk: kode,
            namaProduk: nama,
            merek: input.merek.trim() || null,
            satuan: input.satuan,
            hargaJual: input.harga_jual,
            jumlahStok: input.jumlah_stok,
            stokMinimum: input.stok_minimum,
            statusAktif: input.status_aktif,
            gambarProduk: persistableImage,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menambahkan produk.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiProductRow;
        const created = mapApiProduct(row);
        setProducts((prev) => [created, ...prev]);
        showToast(`Produk "${created.nama_produk}" berhasil ditambahkan.`);
        return { ok: true, data: created };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat menambahkan produk.' };
      }
    },
    [categories, products, showToast]
  );

  const updateProduct = useCallback(
    async (
      id: number,
      input: Omit<Produk, 'id_produk'>
    ): Promise<ActionResult<Produk>> => {
      const kode = input.kode_produk.trim().toUpperCase();
      const nama = input.nama_produk.trim();
      if (!kode) return { ok: false, error: 'Kode produk wajib diisi.' };
      if (products.some((p) => p.id_produk !== id && p.kode_produk.trim().toUpperCase() === kode)) {
        return { ok: false, error: `Kode produk "${kode}" sudah digunakan.` };
      }
      if (!nama) return { ok: false, error: 'Nama produk wajib diisi.' };
      if (!input.id_kategori || !categories.some((c) => c.id_kategori === input.id_kategori)) {
        return { ok: false, error: 'Kategori produk wajib dipilih.' };
      }
      if (!input.satuan) return { ok: false, error: 'Satuan produk wajib dipilih.' };
      if (input.harga_jual <= 0) return { ok: false, error: 'Harga jual harus lebih dari nol.' };
      if (input.stok_minimum < 0) return { ok: false, error: 'Stok minimum tidak boleh negatif.' };
      if (input.jumlah_stok < 0) return { ok: false, error: 'Jumlah stok tidak boleh negatif.' };

      const rawImage = input.gambar_produk?.trim() || '';
      if (
        rawImage.toLowerCase().startsWith('blob:') ||
        rawImage.toLowerCase().startsWith('data:')
      ) {
        return {
          ok: false,
          error: 'Gambar harus diunggah ke server sebelum disimpan.',
        };
      }
      const persistableImage = rawImage.length > 0 ? rawImage : null;

      try {
        const res = await fetch(`/api/products/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idKategori: input.id_kategori,
            kodeProduk: kode,
            namaProduk: nama,
            merek: input.merek.trim() || null,
            satuan: input.satuan,
            hargaJual: input.harga_jual,
            jumlahStok: input.jumlah_stok,
            stokMinimum: input.stok_minimum,
            statusAktif: input.status_aktif,
            gambarProduk: persistableImage,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui produk.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiProductRow;
        const updated = mapApiProduct(row);
        setProducts((prev) => prev.map((p) => (p.id_produk === id ? updated : p)));
        showToast(`Produk "${updated.nama_produk}" berhasil diperbarui.`);
        return { ok: true, data: updated };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui produk.' };
      }
    },
    [categories, products, showToast]
  );

  const productLookupMap = useMemo(() => {
    const map = new Map<number, Produk>();
    for (const archived of Object.values(archivedProducts)) {
      map.set(archived.id_produk, archived);
    }
    for (const active of products) {
      map.set(active.id_produk, active);
    }
    return map;
  }, [archivedProducts, products]);

  const resolveProduct = useCallback(
    (id: number): Produk | undefined => productLookupMap.get(id),
    [productLookupMap]
  );

  const deleteProduct = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = products.find((p) => p.id_produk === id);
      try {
        const res = await fetch(`/api/products/${id}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menghapus produk.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        if (target) {
          setArchivedProducts((prev) => ({
            ...prev,
            [id]: { ...target, status_aktif: false, is_deleted: true },
          }));
        }
        setProducts((prev) => prev.filter((p) => p.id_produk !== id));
        showToast(
          `Produk "${target?.nama_produk ?? ''}" berhasil dihapus dari katalog. Riwayat transaksi tetap utuh.`
        );
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menghapus produk.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [products, showToast]
  );

  const toggleProductStatus = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = products.find((p) => p.id_produk === id);
      if (!target) return { ok: false, error: 'Produk tidak ditemukan.' };
      const nextActive = !target.status_aktif;

      try {
        const res = await fetch(`/api/products/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ statusAktif: nextActive }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal mengubah status produk.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiProductRow;
        const updated = mapApiProduct(row);
        setProducts((prev) => prev.map((p) => (p.id_produk === id ? updated : p)));
        showToast(
          `Produk "${target.nama_produk}" kini ${nextActive ? 'Aktif' : 'Nonaktif'}.`,
          'info'
        );
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat mengubah status produk.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [products, showToast]
  );

  // Suppliers CRUD (MySQL via /api/suppliers)
  const addSupplier = useCallback(
    async (input: Omit<Pemasok, 'id_pemasok'>): Promise<ActionResult<Pemasok>> => {
      if (!input.nama_pemasok.trim()) return { ok: false, error: 'Nama pemasok wajib diisi.' };
      if (!input.nama_kontak.trim()) return { ok: false, error: 'Nama kontak wajib diisi.' };
      if (!input.no_telepon.trim()) return { ok: false, error: 'Nomor telepon wajib diisi.' };
      if (!input.email.trim() || !input.email.includes('@')) {
        return { ok: false, error: 'Format email pemasok tidak valid.' };
      }
      if (!input.alamat.trim()) return { ok: false, error: 'Alamat pemasok wajib diisi.' };

      try {
        const res = await fetch('/api/suppliers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPemasok: input.nama_pemasok.trim(),
            namaKontak: input.nama_kontak.trim(),
            noTelepon: input.no_telepon.trim(),
            alamat: input.alamat.trim(),
            email: input.email.trim(),
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menambahkan pemasok.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiSupplierRow;
        const created = mapApiSupplier(row);
        setSuppliers((prev) => [...prev, created]);
        showToast(`Pemasok "${created.nama_pemasok}" berhasil ditambahkan.`);
        return { ok: true, data: created };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat menambahkan pemasok.' };
      }
    },
    [showToast]
  );

  const updateSupplier = useCallback(
    async (
      id: number,
      input: Omit<Pemasok, 'id_pemasok'>
    ): Promise<ActionResult<Pemasok>> => {
      if (!input.nama_pemasok.trim()) return { ok: false, error: 'Nama pemasok wajib diisi.' };
      if (!input.nama_kontak.trim()) return { ok: false, error: 'Nama kontak wajib diisi.' };
      if (!input.no_telepon.trim()) return { ok: false, error: 'Nomor telepon wajib diisi.' };
      if (!input.email.trim() || !input.email.includes('@')) {
        return { ok: false, error: 'Format email pemasok tidak valid.' };
      }
      if (!input.alamat.trim()) return { ok: false, error: 'Alamat pemasok wajib diisi.' };

      try {
        const res = await fetch(`/api/suppliers/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPemasok: input.nama_pemasok.trim(),
            namaKontak: input.nama_kontak.trim(),
            noTelepon: input.no_telepon.trim(),
            alamat: input.alamat.trim(),
            email: input.email.trim(),
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui data pemasok.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiSupplierRow;
        const updated = mapApiSupplier(row);
        setSuppliers((prev) => prev.map((s) => (s.id_pemasok === id ? updated : s)));
        showToast(`Data pemasok "${updated.nama_pemasok}" berhasil diperbarui.`);
        return { ok: true, data: updated };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui pemasok.' };
      }
    },
    [showToast]
  );

  const deleteSupplier = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = suppliers.find((s) => s.id_pemasok === id);
      try {
        const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menghapus pemasok.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        setSuppliers((prev) => prev.filter((s) => s.id_pemasok !== id));
        showToast(`Pemasok "${target?.nama_pemasok ?? ''}" berhasil dihapus.`);
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menghapus pemasok.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [suppliers, showToast]
  );

  // Customers CRUD (MySQL via /api/customers)
  const addCustomer = useCallback(
    async (input: Omit<Pelanggan, 'id_pelanggan'>): Promise<ActionResult<Pelanggan>> => {
      const nama = input.nama_pelanggan.trim();
      if (!nama) return { ok: false, error: 'Nama pelanggan wajib diisi.' };

      try {
        const res = await fetch('/api/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPelanggan: nama,
            noTelepon: input.no_telepon?.trim() || null,
            alamat: input.alamat?.trim() || null,
            isMember: false,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menambahkan pelanggan.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCustomerRow;
        const { customer: created } = mapApiCustomer(row);
        setCustomers((prev) => [...prev, created]);
        showToast(`Pelanggan "${created.nama_pelanggan}" berhasil ditambahkan.`);
        return { ok: true, data: created };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat menambahkan pelanggan.' };
      }
    },
    [showToast]
  );

  const updateCustomer = useCallback(
    async (
      id: number,
      input: Omit<Pelanggan, 'id_pelanggan'>
    ): Promise<ActionResult<Pelanggan>> => {
      const nama = input.nama_pelanggan.trim();
      if (!nama) return { ok: false, error: 'Nama pelanggan wajib diisi.' };

      try {
        const res = await fetch(`/api/customers/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPelanggan: nama,
            noTelepon: input.no_telepon?.trim() || null,
            alamat: input.alamat?.trim() || null,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui pelanggan.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCustomerRow;
        const { customer: updated } = mapApiCustomer(
          row,
          membershipStatusOverrideRef.current[id]
        );
        setCustomers((prev) => prev.map((c) => (c.id_pelanggan === id ? updated : c)));
        showToast(`Data pelanggan "${updated.nama_pelanggan}" berhasil diperbarui.`);
        return { ok: true, data: updated };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui pelanggan.' };
      }
    },
    [showToast]
  );

  const deleteCustomer = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = customers.find((c) => c.id_pelanggan === id);
      try {
        const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menghapus pelanggan.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        delete membershipStatusOverrideRef.current[id];
        setCustomers((prev) => prev.filter((c) => c.id_pelanggan !== id));
        setCustomerMemberships((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        showToast(`Pelanggan "${target?.nama_pelanggan ?? ''}" berhasil dihapus.`);
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menghapus pelanggan.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [customers, showToast]
  );

  // Membership helpers & CRUD (MySQL Pelanggan.isMember + tanggalDaftarMember)
  const getCustomerMembership = useCallback(
    (customerId: number): CustomerMembershipMeta => {
      return customerMemberships[customerId] ?? { is_member: false };
    },
    [customerMemberships]
  );

  const members = useMemo<MemberCustomer[]>(() => {
    return customers
      .map((c) => {
        const meta = customerMemberships[c.id_pelanggan] ?? { is_member: false };
        return { ...c, ...meta };
      })
      .filter((c) => c.is_member);
  }, [customerMemberships, customers]);

  const registerMember = useCallback(
    async (input: {
      nama_pelanggan: string;
      no_telepon: string;
    }): Promise<ActionResult<MemberCustomer>> => {
      const nama = input.nama_pelanggan.trim();
      if (!nama) {
        return { ok: false, error: 'Nama pelanggan wajib diisi.' };
      }

      const phoneCheck = validatePhoneNumber(input.no_telepon);
      if (!phoneCheck.valid) {
        return { ok: false, error: phoneCheck.error ?? 'Nomor telepon tidak valid.' };
      }

      const cleanPhone = input.no_telepon.trim();
      const normalized = normalizePhoneNumber(cleanPhone);

      const existingMemberWithPhone = customers.find((c) => {
        const meta = customerMemberships[c.id_pelanggan];
        if (!meta?.is_member || !c.no_telepon) return false;
        return normalizePhoneNumber(c.no_telepon) === normalized;
      });

      if (existingMemberWithPhone) {
        return {
          ok: false,
          error: `Nomor telepon "${cleanPhone}" sudah terdaftar atas nama member ${existingMemberWithPhone.nama_pelanggan}.`,
        };
      }

      try {
        const res = await fetch('/api/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPelanggan: nama,
            noTelepon: cleanPhone,
            isMember: true,
            tanggalDaftarMember: new Date().toISOString(),
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal mendaftarkan member baru.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCustomerRow;
        const { customer, membership } = mapApiCustomer(row, 'Active');
        membershipStatusOverrideRef.current[customer.id_pelanggan] = 'Active';

        setCustomers((prev) => {
          const exists = prev.some((c) => c.id_pelanggan === customer.id_pelanggan);
          if (exists) {
            return prev.map((c) =>
              c.id_pelanggan === customer.id_pelanggan ? customer : c
            );
          }
          return [...prev, customer];
        });
        setCustomerMemberships((prev) => ({
          ...prev,
          [customer.id_pelanggan]: membership,
        }));

        const memberRecord: MemberCustomer = { ...customer, ...membership };
        showToast(`Member "${memberRecord.nama_pelanggan}" berhasil didaftarkan!`);
        return { ok: true, data: memberRecord };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat mendaftarkan member.' };
      }
    },
    [customerMemberships, customers, showToast]
  );

  const updateMember = useCallback(
    async (
      id: number,
      input: {
        nama_pelanggan: string;
        no_telepon: string;
        alamat?: string;
        membership_status: MembershipStatus;
      }
    ): Promise<ActionResult<MemberCustomer>> => {
      const target = customers.find((c) => c.id_pelanggan === id);
      const existingMeta = customerMemberships[id];
      if (!target || !existingMeta?.is_member) {
        return { ok: false, error: 'Data member tidak ditemukan.' };
      }

      const nama = input.nama_pelanggan.trim();
      if (!nama) {
        return { ok: false, error: 'Nama pelanggan wajib diisi.' };
      }

      const phoneCheck = validatePhoneNumber(input.no_telepon);
      if (!phoneCheck.valid) {
        return { ok: false, error: phoneCheck.error ?? 'Nomor telepon tidak valid.' };
      }

      const cleanPhone = input.no_telepon.trim();
      const normalized = normalizePhoneNumber(cleanPhone);

      const duplicatePhone = customers.find((c) => {
        if (c.id_pelanggan === id) return false;
        const meta = customerMemberships[c.id_pelanggan];
        if (!meta?.is_member || !c.no_telepon) return false;
        return normalizePhoneNumber(c.no_telepon) === normalized;
      });

      if (duplicatePhone) {
        return {
          ok: false,
          error: `Nomor telepon "${cleanPhone}" sudah digunakan oleh member ${duplicatePhone.nama_pelanggan}.`,
        };
      }

      try {
        const res = await fetch(`/api/customers/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaPelanggan: nama,
            noTelepon: cleanPhone,
            alamat:
              input.alamat !== undefined ? input.alamat.trim() || null : target.alamat ?? null,
            isMember: true,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui data member.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCustomerRow;
        membershipStatusOverrideRef.current[id] = input.membership_status;
        const { customer: updatedCustomer, membership: updatedMeta } = mapApiCustomer(
          row,
          input.membership_status
        );

        setCustomers((prev) =>
          prev.map((c) => (c.id_pelanggan === id ? updatedCustomer : c))
        );
        setCustomerMemberships((prev) => ({
          ...prev,
          [id]: updatedMeta,
        }));

        const memberRecord: MemberCustomer = { ...updatedCustomer, ...updatedMeta };
        showToast(`Data member "${memberRecord.nama_pelanggan}" berhasil diperbarui.`);
        return { ok: true, data: memberRecord };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui member.' };
      }
    },
    [customerMemberships, customers, showToast]
  );

  const deleteMember = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = customers.find((c) => c.id_pelanggan === id);
      try {
        const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menghapus data member.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        delete membershipStatusOverrideRef.current[id];
        setCustomers((prev) => prev.filter((c) => c.id_pelanggan !== id));
        setCustomerMemberships((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        showToast(`Data member "${target?.nama_pelanggan ?? ''}" berhasil dihapus.`);
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menghapus data member.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [customers, showToast]
  );

  // Cashiers CRUD (MySQL via /api/cashiers)
  const refreshCashiers = useCallback(async (): Promise<ActionResult<Kasir[]>> => {
    try {
      const rows = await fetchJsonArray<ApiCashierRow>('/api/cashiers');
      const nextCashiers: Kasir[] = [];
      const nextCounts: Record<number, number> = {};
      for (const row of rows) {
        const mapped = mapApiCashier(row);
        nextCashiers.push(mapped);
        if (typeof row._count?.penjualan === 'number') {
          nextCounts[mapped.id_kasir] = row._count.penjualan;
        }
      }
      setCashiers(nextCashiers);
      setCashierTransactionCounts(nextCounts);
      return { ok: true, data: nextCashiers };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal memuat data kasir dari database.';
      return { ok: false, error: message };
    }
  }, []);

  const addCashier = useCallback(
    async (input: Omit<Kasir, 'id_kasir'>): Promise<ActionResult<Kasir>> => {
      const kode = input.kode_kasir.trim().toUpperCase();
      const nama = input.nama_kasir.trim();
      const phone = input.no_telepon.trim();
      if (!kode) return { ok: false, error: 'Kode kasir wajib diisi.' };
      if (cashiers.some((c) => c.kode_kasir.trim().toUpperCase() === kode)) {
        return { ok: false, error: `Kode kasir "${kode}" sudah terdaftar.` };
      }
      if (!nama) return { ok: false, error: 'Nama kasir wajib diisi.' };

      try {
        const res = await fetch('/api/cashiers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kodeKasir: kode,
            namaKasir: nama,
            noTelepon: phone || null,
            statusAktif: input.status_aktif,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menambahkan kasir.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCashierRow;
        const created = mapApiCashier(row);
        await refreshCashiers();
        showToast(`Kasir "${created.nama_kasir}" berhasil ditambahkan.`);
        return { ok: true, data: created };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat menambahkan kasir.' };
      }
    },
    [cashiers, refreshCashiers, showToast]
  );

  const updateCashier = useCallback(
    async (
      id: number,
      input: Omit<Kasir, 'id_kasir'>
    ): Promise<ActionResult<Kasir>> => {
      const kode = input.kode_kasir.trim().toUpperCase();
      const nama = input.nama_kasir.trim();
      const phone = input.no_telepon.trim();
      if (!kode) return { ok: false, error: 'Kode kasir wajib diisi.' };
      if (cashiers.some((c) => c.id_kasir !== id && c.kode_kasir.trim().toUpperCase() === kode)) {
        return { ok: false, error: `Kode kasir "${kode}" sudah terdaftar.` };
      }
      if (!nama) return { ok: false, error: 'Nama kasir wajib diisi.' };

      try {
        const res = await fetch(`/api/cashiers/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kodeKasir: kode,
            namaKasir: nama,
            noTelepon: phone || null,
            statusAktif: input.status_aktif,
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal memperbarui data kasir.');
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiCashierRow;
        const updated = mapApiCashier(row);
        await refreshCashiers();
        showToast(`Data kasir "${updated.nama_kasir}" berhasil diperbarui.`);
        return { ok: true, data: updated };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat memperbarui kasir.' };
      }
    },
    [cashiers, refreshCashiers, showToast]
  );

  const toggleCashierStatus = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = cashiers.find((c) => c.id_kasir === id);
      if (!target) return { ok: false, error: 'Kasir tidak ditemukan.' };
      const nextActive = !target.status_aktif;

      try {
        const res = await fetch(`/api/cashiers/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ statusAktif: nextActive }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal mengubah status kasir.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        await refreshCashiers();
        showToast(
          `Status kasir "${target.nama_kasir}" diubah menjadi ${nextActive ? 'Aktif' : 'Nonaktif'}.`,
          'info'
        );
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat mengubah status kasir.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [cashiers, refreshCashiers, showToast]
  );

  const deleteCashier = useCallback(
    async (id: number): Promise<ActionResult> => {
      const target = cashiers.find((c) => c.id_kasir === id);
      try {
        const res = await fetch(`/api/cashiers/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const error = await parseErrorMessage(res, 'Gagal menonaktifkan kasir.');
          showToast(error, 'error');
          return { ok: false, error };
        }
        await refreshCashiers();
        showToast(`Kasir "${target?.nama_kasir ?? ''}" berhasil dinonaktifkan.`, 'info');
        return { ok: true };
      } catch {
        const error = 'Gagal terhubung ke server saat menonaktifkan kasir.';
        showToast(error, 'error');
        return { ok: false, error };
      }
    },
    [cashiers, refreshCashiers, showToast]
  );

  // Create Purchase (MySQL via /api/purchases)
  const createPurchase = useCallback(
    async (input: CreatePurchaseInput): Promise<ActionResult<Pembelian>> => {
      if (!input.id_pemasok || !suppliers.some((s) => s.id_pemasok === input.id_pemasok)) {
        return { ok: false, error: 'Pemasok wajib dipilih.' };
      }
      const noFaktur = input.no_faktur.trim();
      if (!noFaktur) return { ok: false, error: 'Nomor faktur wajib diisi.' };
      if (
        purchases.some(
          (p) =>
            p.id_pemasok === input.id_pemasok &&
            p.no_faktur.toLowerCase() === noFaktur.toLowerCase()
        )
      ) {
        return { ok: false, error: `Nomor faktur "${noFaktur}" sudah digunakan.` };
      }
      if (input.items.length === 0) {
        return { ok: false, error: 'Tambahkan minimal satu produk ke daftar pembelian.' };
      }

      for (const item of input.items) {
        if (item.jumlah_beli <= 0) {
          return { ok: false, error: 'Jumlah pembelian setiap produk harus lebih dari nol.' };
        }
        if (item.harga_beli <= 0) {
          return { ok: false, error: 'Harga beli setiap produk harus lebih dari nol.' };
        }
        const prod = products.find((p) => p.id_produk === item.id_produk && !p.is_deleted);
        if (!prod) {
          return {
            ok: false,
            error: 'Salah satu produk tidak ditemukan atau sudah dihapus dari katalog.',
          };
        }
        if (isCategoryDeleted(prod.id_kategori)) {
          return {
            ok: false,
            error: `Produk "${prod.nama_produk}" tidak dapat dibeli karena kategorinya sudah dihapus.`,
          };
        }
      }

      try {
        const res = await fetch('/api/purchases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idPemasok: input.id_pemasok,
            noFaktur,
            tanggalPembelian: input.tanggal_pembelian || new Date().toISOString(),
            keterangan: input.keterangan?.trim() || null,
            items: input.items.map((item) => ({
              idProduk: item.id_produk,
              jumlahBeli: item.jumlah_beli,
              hargaBeli: item.harga_beli,
            })),
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(
            res,
            'Gagal menyimpan transaksi pembelian.'
          );
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiPurchaseRow;
        const {
          purchase: newPurchase,
          details: newDetails,
          referencedProducts,
          referencedCategories,
        } = mapApiPurchase(row);

        const addedMap = new Map<number, number>();
        for (const d of newDetails) {
          addedMap.set(d.id_produk, (addedMap.get(d.id_produk) ?? 0) + d.jumlah_beli);
        }

        if (referencedProducts.length > 0) {
          setArchivedProducts((prev) => {
            const next = { ...prev };
            for (const rp of referencedProducts) {
              next[rp.id_produk] = rp;
            }
            return next;
          });
        }
        if (referencedCategories.length > 0) {
          setArchivedCategories((prev) => {
            const next = { ...prev };
            for (const rc of referencedCategories) {
              next[rc.id_kategori] = rc;
            }
            return next;
          });
        }
        setPurchases((prev) => [newPurchase, ...prev]);
        setPurchaseDetails((prev) => [...prev, ...newDetails]);
        setProducts((prev) =>
          prev.map((prod) => {
            const addedQty = addedMap.get(prod.id_produk);
            if (!addedQty) return prod;
            return { ...prod, jumlah_stok: prod.jumlah_stok + addedQty };
          })
        );

        showToast(
          `Pembelian "${newPurchase.no_faktur}" berhasil disimpan dan stok diperbarui.`
        );
        return { ok: true, data: newPurchase };
      } catch {
        return {
          ok: false,
          error: 'Gagal terhubung ke server saat menyimpan pembelian.',
        };
      }
    },
    [isCategoryDeleted, products, purchases, showToast, suppliers]
  );

  // Create Sale (POS — MySQL via /api/sales, Cash Only)
  const createSale = useCallback(
    async (
      input: CreateSaleInput
    ): Promise<ActionResult<{ sale: Penjualan; details: RincianPenjualan[] }>> => {
      const cashier = cashiers.find((c) => c.id_kasir === input.id_kasir);
      if (!cashier) {
        return { ok: false, error: 'Setiap penjualan wajib memiliki petugas kasir.' };
      }
      if (!cashier.status_aktif) {
        return { ok: false, error: 'Kasir yang dipilih sedang berstatus nonaktif.' };
      }
      if (input.items.length === 0) {
        return { ok: false, error: 'Keranjang kosong. Tambahkan minimal satu produk.' };
      }

      for (const item of input.items) {
        if (item.jumlah_jual <= 0) {
          return { ok: false, error: 'Jumlah produk harus lebih dari nol.' };
        }
        const prod = products.find((p) => p.id_produk === item.id_produk);
        if (!prod || prod.is_deleted) {
          return {
            ok: false,
            error: 'Terdapat produk yang tidak ditemukan atau sudah dihapus dari katalog.',
          };
        }
        if (isCategoryDeleted(prod.id_kategori)) {
          return {
            ok: false,
            error: `Produk "${prod.nama_produk}" tidak dapat dijual karena kategorinya sudah dihapus.`,
          };
        }
        if (!prod.status_aktif) {
          return { ok: false, error: `Produk "${prod.nama_produk}" sedang nonaktif.` };
        }
        if (item.jumlah_jual > prod.jumlah_stok) {
          return {
            ok: false,
            error: `Stok "${prod.nama_produk}" tidak mencukupi (tersedia ${prod.jumlah_stok} ${prod.satuan}).`,
          };
        }
      }

      const rawSubtotal = input.items.reduce(
        (sum, item) => sum + item.jumlah_jual * item.harga_satuan,
        0
      );
      const membershipMeta = input.id_pelanggan
        ? customerMemberships[input.id_pelanggan] ?? { is_member: false }
        : null;
      const discountPreview = calculateMembershipDiscount(rawSubtotal, membershipMeta);

      if (input.jumlah_bayar < discountPreview.finalTotal) {
        return {
          ok: false,
          error: 'Jumlah pembayaran tidak boleh kurang dari total akhir.',
        };
      }

      try {
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idKasir: input.id_kasir,
            idPelanggan: input.id_pelanggan ?? null,
            metodePembayaran: 'Tunai',
            jumlahBayar: input.jumlah_bayar,
            membershipStatus: membershipMeta?.membership_status,
            items: input.items.map((item) => ({
              idProduk: item.id_produk,
              jumlahJual: item.jumlah_jual,
            })),
          }),
        });
        if (!res.ok) {
          const error = await parseErrorMessage(
            res,
            'Gagal memproses transaksi penjualan.'
          );
          return { ok: false, error };
        }
        const row = (await res.json()) as ApiSaleRow;
        const {
          sale: newSale,
          details: newDetails,
          discountMeta,
          referencedProducts,
          referencedCategories,
        } = mapApiSale(row);

        const soldMap = new Map<number, number>();
        for (const d of newDetails) {
          soldMap.set(d.id_produk, (soldMap.get(d.id_produk) ?? 0) + d.jumlah_jual);
        }

        if (referencedProducts.length > 0) {
          setArchivedProducts((prev) => {
            const next = { ...prev };
            for (const rp of referencedProducts) {
              next[rp.id_produk] = rp;
            }
            return next;
          });
        }
        if (referencedCategories.length > 0) {
          setArchivedCategories((prev) => {
            const next = { ...prev };
            for (const rc of referencedCategories) {
              next[rc.id_kategori] = rc;
            }
            return next;
          });
        }
        setSales((prev) => [newSale, ...prev]);
        setSaleDetails((prev) => [...prev, ...newDetails]);
        setCashierTransactionCounts((prev) => ({
          ...prev,
          [newSale.id_kasir]: (prev[newSale.id_kasir] ?? 0) + 1,
        }));
        if (discountMeta) {
          setSaleDiscountMeta((prev) => ({
            ...prev,
            [newSale.id_penjualan]: discountMeta,
          }));
        }
        setProducts((prev) =>
          prev.map((prod) => {
            const soldQty = soldMap.get(prod.id_produk);
            if (!soldQty) return prod;
            return { ...prod, jumlah_stok: Math.max(0, prod.jumlah_stok - soldQty) };
          })
        );

        showToast(
          discountMeta?.is_member_discount
            ? `Transaksi ${newSale.no_struk} selesai dengan diskon member 10%!`
            : `Transaksi ${newSale.no_struk} berhasil diselesaikan!`
        );
        return { ok: true, data: { sale: newSale, details: newDetails } };
      } catch {
        return {
          ok: false,
          error: 'Gagal terhubung ke server saat memproses transaksi penjualan.',
        };
      }
    },
    [cashiers, customerMemberships, isCategoryDeleted, products, showToast]
  );

  const updateSettings = useCallback(
    (next: StoreSettings) => {
      setSettings(next);
      showToast('Pengaturan identitas toko berhasil disimpan.');
    },
    [showToast]
  );

  const resetDummyData = useCallback(async () => {
    setSettings(initialStoreSettings);
    await refreshData();
    showToast('Data berhasil disinkronkan ulang dari database MySQL.', 'info');
  }, [refreshData, showToast]);

  const value = useMemo<SmartMartContextValue>(
    () => ({
      categories,
      deletedCategories,
      products,
      suppliers,
      purchases,
      purchaseDetails,
      customers,
      customerMemberships,
      members,
      saleDiscountMeta,
      cashiers,
      cashierTransactionCounts,
      sales,
      saleDetails,
      settings,
      activePersona,
      isPersonaHydrated,
      isRoleAuthenticated,
      isLoadingData,
      dataError,
      toasts,
      setActivePersona,
      logoutPersona,
      showToast,
      dismissToast,
      refreshData,
      resolveCategory,
      isCategoryDeleted,
      addCategory,
      updateCategory,
      deleteCategory,
      restoreCategory,
      resolveProduct,
      addProduct,
      updateProduct,
      deleteProduct,
      toggleProductStatus,
      addSupplier,
      updateSupplier,
      deleteSupplier,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      getCustomerMembership,
      registerMember,
      updateMember,
      deleteMember,
      refreshCashiers,
      addCashier,
      updateCashier,
      toggleCashierStatus,
      deleteCashier,
      createPurchase,
      createSale,
      updateSettings,
      resetDummyData,
    }),
    [
      categories,
      deletedCategories,
      products,
      suppliers,
      purchases,
      purchaseDetails,
      customers,
      customerMemberships,
      members,
      saleDiscountMeta,
      cashiers,
      cashierTransactionCounts,
      sales,
      saleDetails,
      settings,
      activePersona,
      isPersonaHydrated,
      isRoleAuthenticated,
      isLoadingData,
      dataError,
      toasts,
      setActivePersona,
      logoutPersona,
      showToast,
      dismissToast,
      refreshData,
      resolveCategory,
      isCategoryDeleted,
      addCategory,
      updateCategory,
      deleteCategory,
      restoreCategory,
      resolveProduct,
      addProduct,
      updateProduct,
      deleteProduct,
      toggleProductStatus,
      addSupplier,
      updateSupplier,
      deleteSupplier,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      getCustomerMembership,
      registerMember,
      updateMember,
      deleteMember,
      refreshCashiers,
      addCashier,
      updateCashier,
      toggleCashierStatus,
      deleteCashier,
      createPurchase,
      createSale,
      updateSettings,
      resetDummyData,
    ]
  );

  return <SmartMartContext.Provider value={value}>{children}</SmartMartContext.Provider>;
}

export function useSmartMart(): SmartMartContextValue {
  const ctx = useContext(SmartMartContext);
  if (!ctx) {
    throw new Error('useSmartMart must be used within a SmartMartProvider');
  }
  return ctx;
}
