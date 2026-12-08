import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import {
  ALLOWED_PRODUCT_IMAGE_MIME_TO_EXT,
  deleteManagedProductImageIfUnused,
  detectImageMimeFromBuffer,
  isManagedProductUploadPath,
  MAX_PRODUCT_IMAGE_BYTES,
  PRODUCTS_UPLOAD_DIR,
  PUBLIC_PRODUCT_UPLOAD_PREFIX,
} from '@/lib/productImageStorage';

export const runtime = 'nodejs';

// POST: Unggah gambar produk permanen ke public/uploads/products/
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const entry = formData.get('file');

    if (!(entry instanceof File)) {
      return NextResponse.json(
        { message: 'File gambar tidak ditemukan dalam permintaan.' },
        { status: 400 }
      );
    }

    if (entry.size <= 0) {
      return NextResponse.json(
        { message: 'File gambar kosong.' },
        { status: 400 }
      );
    }

    if (entry.size > MAX_PRODUCT_IMAGE_BYTES) {
      return NextResponse.json(
        { message: 'Ukuran gambar maksimal 3 MB.' },
        { status: 400 }
      );
    }

    const declaredMime = entry.type.toLowerCase();
    if (!ALLOWED_PRODUCT_IMAGE_MIME_TO_EXT[declaredMime]) {
      return NextResponse.json(
        { message: 'Format gambar harus berupa JPEG, PNG, atau WebP.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detectedMime = detectImageMimeFromBuffer(buffer);
    if (!detectedMime || !ALLOWED_PRODUCT_IMAGE_MIME_TO_EXT[detectedMime]) {
      return NextResponse.json(
        {
          message:
            'Isi file tidak valid. Pastikan file benar-benar gambar JPEG, PNG, atau WebP.',
        },
        { status: 400 }
      );
    }

    const ext = ALLOWED_PRODUCT_IMAGE_MIME_TO_EXT[detectedMime];
    const filename = `product-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

    await mkdir(PRODUCTS_UPLOAD_DIR, { recursive: true });
    const destination = path.join(PRODUCTS_UPLOAD_DIR, filename);
    await writeFile(destination, buffer);

    const url = `${PUBLIC_PRODUCT_UPLOAD_PREFIX}${filename}`;
    return NextResponse.json({ url, filename }, { status: 201 });
  } catch (error) {
    console.error('POST /api/upload/product-image error:', error);

    return NextResponse.json(
      { message: 'Gagal menyimpan file gambar produk ke server.' },
      { status: 500 }
    );
  }
}

// DELETE: Bersihkan file upload yang belum terpakai (misalnya saat simpan produk gagal)
export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as { url?: unknown };
    const url = typeof body.url === 'string' ? body.url.trim() : '';

    if (!isManagedProductUploadPath(url)) {
      return NextResponse.json(
        { message: 'Path file upload tidak valid.' },
        { status: 400 }
      );
    }

    await deleteManagedProductImageIfUnused(url);
    return NextResponse.json({ message: 'File gambar dibersihkan.' });
  } catch (error) {
    console.error('DELETE /api/upload/product-image error:', error);

    return NextResponse.json(
      { message: 'Gagal membersihkan file gambar.' },
      { status: 400 }
    );
  }
}
