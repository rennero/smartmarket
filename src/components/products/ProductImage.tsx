'use client';

import React from 'react';
import Image from 'next/image';
import {
  Apple,
  Coffee,
  Cookie,
  Flame,
  Home,
  Milk,
  Package,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { cn } from '@/lib/utils';

type IconVisual = {
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
  fg: string;
};

const VISUALS: Record<string, IconVisual> = {
  staple: { icon: Wheat, bg: 'bg-amber-50', fg: 'text-amber-600' },
  beverage: { icon: Coffee, bg: 'bg-sky-50', fg: 'text-sky-600' },
  snack: { icon: Cookie, bg: 'bg-orange-50', fg: 'text-orange-600' },
  dairy: { icon: Milk, bg: 'bg-indigo-50', fg: 'text-indigo-600' },
  fresh: { icon: Apple, bg: 'bg-emerald-50', fg: 'text-emerald-600' },
  care: { icon: Sparkles, bg: 'bg-pink-50', fg: 'text-pink-600' },
  home: { icon: Home, bg: 'bg-teal-50', fg: 'text-teal-600' },
  frozen: { icon: Flame, bg: 'bg-rose-50', fg: 'text-rose-600' },
  default: { icon: Package, bg: 'bg-emerald-50/70', fg: 'text-emerald-600' },
};

const categoryPalette: IconVisual[] = [
  VISUALS.staple,
  VISUALS.beverage,
  VISUALS.snack,
  VISUALS.dairy,
  VISUALS.fresh,
  VISUALS.care,
  VISUALS.home,
  VISUALS.frozen,
];

function matchVisualByText(text: string): IconVisual | null {
  const lower = text.toLowerCase();
  if (!lower.trim()) return null;

  if (/\b(susu|dairy|yogurt|yoghurt|keju|mentega|butter|krimer)\b/.test(lower)) {
    return VISUALS.dairy;
  }
  if (
    /\b(minuman|teh|kopi|air|jus|juice|sirup|soda|cola|fanta|sprite|pocari|yakult|drink|beverage|botol|galon)\b/.test(
      lower
    )
  ) {
    return VISUALS.beverage;
  }
  if (
    /\b(snack|ringan|biskuit|biscuit|pocky|wafer|keripik|chips|cokelat|coklat|permen|candy|kue|roti|cake|chiki|oreo|makanan)\b/.test(
      lower
    )
  ) {
    return VISUALS.snack;
  }
  if (
    /\b(sembako|beras|tepung|gula|minyak|mie|mi|bumbu|kecap|saus|saos|garam|pokok|pasta)\b/.test(
      lower
    )
  ) {
    return VISUALS.staple;
  }
  if (
    /\b(buah|sayur|segar|fresh|daging|ayam|ikan|telur|apel|jeruk|pisang|tomat|cabai|bawang)\b/.test(
      lower
    )
  ) {
    return VISUALS.fresh;
  }
  if (
    /\b(sabun|sampo|shampoo|perawatan|kosmetik|skincare|pasta gigi|odol|sikat|tisu|tissue|parfum|deodoran|personal|mandi)\b/.test(
      lower
    )
  ) {
    return VISUALS.care;
  }
  if (
    /\b(rumah tangga|deterjen|detergen|pembersih|pewangi|pel|sapu|cuci|piring|plastik|baterai)\b/.test(
      lower
    )
  ) {
    return VISUALS.home;
  }
  if (/\b(frozen|beku|es krim|ice cream|sosis|nugget|bakso|instan|pedas)\b/.test(lower)) {
    return VISUALS.frozen;
  }

  return null;
}

interface ProductImageProps {
  src?: string;
  alt: string;
  categoryId?: number;
  size?: 'xs' | 'sm' | 'md' | 'card' | 'preview';
  className?: string;
}

const sizeClasses: Record<NonNullable<ProductImageProps['size']>, string> = {
  xs: 'h-9 w-9 rounded-lg',
  sm: 'h-11 w-11 rounded-xl',
  md: 'h-16 w-16 rounded-xl',
  card: 'h-36 w-full rounded-xl',
  preview: 'h-44 w-full rounded-2xl',
};

const iconSizeClasses: Record<NonNullable<ProductImageProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  card: 'h-10 w-10',
  preview: 'h-12 w-12',
};

export function ProductImage({
  src,
  alt,
  categoryId = 0,
  size = 'sm',
  className,
}: ProductImageProps) {
  const { categories } = useSmartMart();
  const categoryName =
    categoryId > 0
      ? categories.find((c) => c.id_kategori === categoryId)?.nama_kategori ?? ''
      : '';

  const paletteIndex =
    categoryId > 0 ? (categoryId - 1) % categoryPalette.length : -1;

  const visual =
    matchVisualByText(alt) ??
    matchVisualByText(categoryName) ??
    (paletteIndex >= 0 ? categoryPalette[paletteIndex] : VISUALS.default);

  const FallbackIcon = visual.icon;

  if (src) {
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden border border-slate-200/80 bg-slate-100',
          sizeClasses[size],
          className
        )}
      >
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          sizes={size === 'card' || size === 'preview' ? '320px' : '64px'}
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col items-center justify-center border border-slate-200/70',
        visual.bg,
        visual.fg,
        sizeClasses[size],
        className
      )}
      aria-label={alt}
    >
      <FallbackIcon className={iconSizeClasses[size]} />
      {(size === 'card' || size === 'preview') && (
        <span className="mt-1.5 text-[11px] font-medium opacity-75">Tanpa Gambar</span>
      )}
    </div>
  );
}
