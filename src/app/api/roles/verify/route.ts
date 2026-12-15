import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ALL_ROLES, PersonaRole, ROLE_CONFIGS } from '@/lib/roles';

export const runtime = 'nodejs';

function isValidRole(value: unknown): value is PersonaRole {
  return typeof value === 'string' && ALL_ROLES.includes(value as PersonaRole);
}

function getExpectedRoleCode(role: PersonaRole): string | undefined {
  switch (role) {
    case 'Admin':
      return process.env.ROLE_CODE_ADMIN?.trim();
    case 'Kasir':
      return process.env.ROLE_CODE_KASIR?.trim();
    case 'Owner':
      return process.env.ROLE_CODE_OWNER?.trim();
  }
}

function safeCompareCode(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { role?: unknown; code?: unknown };

    if (!isValidRole(body.role)) {
      return NextResponse.json(
        { ok: false, message: 'Role tujuan tidak valid.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!code) {
      return NextResponse.json(
        { ok: false, message: 'Kode verifikasi wajib diisi.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const expectedCode = getExpectedRoleCode(body.role);
    if (!expectedCode) {
      return NextResponse.json(
        { ok: false, message: 'Kode verifikasi pada server belum dikonfigurasi.' },
        { status: 500, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!safeCompareCode(code, expectedCode)) {
      const label = ROLE_CONFIGS[body.role].label;
      return NextResponse.json(
        { ok: false, message: `Kode verifikasi untuk akun ${label} salah.` },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { ok: true, role: body.role },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('POST /api/roles/verify error:', error);
    return NextResponse.json(
      { ok: false, message: 'Gagal memverifikasi kode akses.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
