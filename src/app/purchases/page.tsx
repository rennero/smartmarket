import React from 'react';
import { PurchasesPageClient } from '@/components/transactions/PurchasesPageClient';

interface PurchasesPageProps {
  searchParams: Promise<{ restock?: string | string[] }>;
}

export default async function PurchasesPage({ searchParams }: PurchasesPageProps) {
  const resolved = await searchParams;
  const rawRestock = Array.isArray(resolved.restock)
    ? resolved.restock[0]
    : resolved.restock;
  const parsed = rawRestock ? Number(rawRestock) : NaN;
  const restockProductId =
    Number.isInteger(parsed) && parsed > 0 ? parsed : null;

  return <PurchasesPageClient restockProductId={restockProductId} />;
}
