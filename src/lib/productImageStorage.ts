import path from 'node:path';
import { unlink } from 'node:fs/promises';
import { prisma } from '@/lib/prisma';

export const PRODUCTS_UPLOAD_DIR = path.join(
  process.cwd(),
  'public',
  'uploads',
  'products'
);

export const PUBLIC_PRODUCT_UPLOAD_PREFIX = '/uploads/products/';
export const MAX_PRODUCT_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

export const ALLOWED_PRODUCT_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const SAFE_UPLOAD_FILENAME_REGEX = /^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i;

export function detectImageMimeFromBuffer(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function isManagedProductUploadPath(
  imagePath: string | null | undefined
): imagePath is string {
  if (typeof imagePath !== 'string') return false;
  if (!imagePath.startsWith(PUBLIC_PRODUCT_UPLOAD_PREFIX)) return false;

  const filename = imagePath.slice(PUBLIC_PRODUCT_UPLOAD_PREFIX.length);
  if (!filename || path.basename(filename) !== filename) return false;
  return SAFE_UPLOAD_FILENAME_REGEX.test(filename);
}

export function resolveManagedProductUploadFile(filename: string): string | null {
  if (!filename || path.basename(filename) !== filename) return null;
  if (!SAFE_UPLOAD_FILENAME_REGEX.test(filename)) return null;

  const fullPath = path.resolve(PRODUCTS_UPLOAD_DIR, filename);
  const resolvedDir = path.resolve(PRODUCTS_UPLOAD_DIR);
  if (!fullPath.startsWith(resolvedDir + path.sep)) {
    return null;
  }
  return fullPath;
}

export function sanitizePermanentProductImagePath(
  input: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (input === null || input === undefined) {
    return { ok: true, value: null };
  }
  if (typeof input !== 'string') {
    return { ok: false, error: 'Path gambar produk tidak valid.' };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('blob:') || lower.startsWith('data:')) {
    return {
      ok: false,
      error:
        'URL sementara (blob/base64) tidak dapat disimpan permanen. Unggah gambar melalui endpoint upload terlebih dahulu.',
    };
  }

  if (trimmed.length > 255) {
    return {
      ok: false,
      error: 'Path gambar produk melebihi batas maksimum 255 karakter.',
    };
  }

  if (trimmed.includes('..')) {
    return { ok: false, error: 'Path gambar produk tidak valid.' };
  }

  const isRelativePath = trimmed.startsWith('/');
  const isHttpUrl = lower.startsWith('http://') || lower.startsWith('https://');
  if (!isRelativePath && !isHttpUrl) {
    return { ok: false, error: 'Format path gambar produk tidak valid.' };
  }

  return { ok: true, value: trimmed };
}

export async function deleteManagedProductImageIfUnused(
  imagePath: string | null | undefined,
  excludeProductId?: number
): Promise<void> {
  if (!isManagedProductUploadPath(imagePath)) return;

  try {
    const stillUsedCount = await prisma.produk.count({
      where: {
        gambarProduk: imagePath,
        ...(excludeProductId !== undefined
          ? { idProduk: { not: excludeProductId } }
          : {}),
      },
    });

    if (stillUsedCount > 0) {
      return;
    }

    const filename = imagePath.slice(PUBLIC_PRODUCT_UPLOAD_PREFIX.length);
    const fullPath = resolveManagedProductUploadFile(filename);
    if (!fullPath) return;

    await unlink(fullPath);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: unknown }).code
        : undefined;
    if (code !== 'ENOENT') {
      console.error('Gagal menghapus file gambar produk lama:', error);
    }
  }
}
