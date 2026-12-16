import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, database: "connected" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/health database error:", error);
    return NextResponse.json(
      {
        ok: false,
        database: "disconnected",
        message:
          "Tidak dapat terhubung ke database MySQL (127.0.0.1:3306). Pastikan layanan MySQL di XAMPP sudah dijalankan.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
