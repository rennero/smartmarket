import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { resolveManagedProductUploadFile } from '@/lib/productImageStorage';

export const runtime = 'nodejs';

type Context = {
  params: Promise<{ filename: string }>;
};

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

// GET: Melayani gambar produk dari public/uploads/products/ termasuk file baru di mode produksi
export async function GET(_request: Request, { params }: Context) {
  try {
    const { filename } = await params;
    const fullPath = resolveManagedProductUploadFile(filename);

    if (!fullPath) {
      return NextResponse.json(
        { message: 'File gambar tidak valid' },
        { status: 400 }
      );
    }

    const fileBuffer = await readFile(fullPath);
    const ext = path.extname(filename).toLowerCase();
    const contentType = EXT_TO_CONTENT_TYPE[ext] ?? 'application/octet-stream';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: unknown }).code
        : undefined;

    if (code === 'ENOENT') {
      return NextResponse.json(
        { message: 'Gambar produk tidak ditemukan' },
        { status: 404 }
      );
    }

    console.error('GET /uploads/products/[filename] error:', error);
    return NextResponse.json(
      { message: 'Gagal membaca file gambar produk' },
      { status: 500 }
    );
  }
}
