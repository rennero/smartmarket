import type {
  CustomerMembershipMeta,
  MembershipDiscountSummary,
} from '@/types';

export const MEMBERSHIP_MIN_SUBTOTAL = 200000;
export const MEMBERSHIP_DISCOUNT_RATE = 0.1;

export function formatMemberId(customerId: number): string {
  return `MBR-${String(customerId).padStart(4, '0')}`;
}

/**
 * Normalizes phone numbers so formatting differences (spaces, dashes, +62 vs 0)
 * are caught consistently during duplicate validation and search.
 */
export function normalizePhoneNumber(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+62')) {
    return `0${cleaned.slice(3)}`;
  }
  if (cleaned.startsWith('62') && cleaned.length >= 11) {
    return `0${cleaned.slice(2)}`;
  }
  return cleaned.replace(/\+/g, '');
}

export function validatePhoneNumber(phone: string): { valid: boolean; error?: string } {
  const trimmed = phone.trim();
  if (!trimmed) {
    return { valid: false, error: 'Nomor telepon wajib diisi.' };
  }
  if (!/^[0-9+\-\s()]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Nomor telepon hanya boleh berisi angka, spasi, tanda hubung (-), atau +.',
    };
  }
  const normalized = normalizePhoneNumber(trimmed);
  if (normalized.length < 10 || normalized.length > 15) {
    return {
      valid: false,
      error: 'Nomor telepon harus terdiri dari 10 hingga 15 digit angka.',
    };
  }
  if (!normalized.startsWith('0')) {
    return {
      valid: false,
      error: 'Format nomor telepon tidak valid (contoh: 0812-3456-7890 atau +62812...).',
    };
  }
  return { valid: true };
}

/**
 * Calculates the 10% membership discount strictly once from the transaction subtotal.
 * Rules:
 * - Subtotal > Rp200,000 AND active registered member => 10% discount
 * - Subtotal <= Rp200,000 (including exactly Rp200,000) => 0% discount
 * - Non-member or Inactive member => 0% discount
 */
export function calculateMembershipDiscount(
  subtotal: number,
  membership: CustomerMembershipMeta | null | undefined
): MembershipDiscountSummary {
  const safeSubtotal = Math.max(0, subtotal);

  if (safeSubtotal === 0) {
    return {
      subtotal: 0,
      isEligible: false,
      discountRate: 0,
      discountAmount: 0,
      finalTotal: 0,
      remainingForDiscount: MEMBERSHIP_MIN_SUBTOTAL + 1,
      reason: 'empty_cart',
    };
  }

  if (!membership || !membership.is_member) {
    return {
      subtotal: safeSubtotal,
      isEligible: false,
      discountRate: 0,
      discountAmount: 0,
      finalTotal: safeSubtotal,
      remainingForDiscount: Math.max(0, MEMBERSHIP_MIN_SUBTOTAL + 1 - safeSubtotal),
      reason: 'non_member',
    };
  }

  if (membership.membership_status !== 'Active') {
    return {
      subtotal: safeSubtotal,
      isEligible: false,
      discountRate: 0,
      discountAmount: 0,
      finalTotal: safeSubtotal,
      remainingForDiscount: 0,
      reason: 'inactive_member',
    };
  }

  if (safeSubtotal <= MEMBERSHIP_MIN_SUBTOTAL) {
    return {
      subtotal: safeSubtotal,
      isEligible: false,
      discountRate: 0,
      discountAmount: 0,
      finalTotal: safeSubtotal,
      remainingForDiscount: MEMBERSHIP_MIN_SUBTOTAL + 1 - safeSubtotal,
      reason: 'below_threshold',
    };
  }

  const discountAmount = Math.round(safeSubtotal * MEMBERSHIP_DISCOUNT_RATE);
  return {
    subtotal: safeSubtotal,
    isEligible: true,
    discountRate: MEMBERSHIP_DISCOUNT_RATE,
    discountAmount,
    finalTotal: safeSubtotal - discountAmount,
    remainingForDiscount: 0,
    reason: 'eligible',
  };
}
