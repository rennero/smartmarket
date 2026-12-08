import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getPrismaErrorCode(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = (error as { code?: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}

// GET: Mengambil seluruh data kasir dari database
export async function GET() {
    try {
        const cashiers = await prisma.kasir.findMany({
            orderBy: {
                idKasir: "asc",
            },
            include: {
                _count: {
                    select: {
                        penjualan: true,
                    },
                },
            },
        });

        return NextResponse.json(cashiers);
    } catch (error) {
        console.error("GET cashiers error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data kasir" },
            { status: 500 }
        );
    }
}

// POST: Menambahkan kasir baru dengan validasi kodeKasir & namaKasir serta cek duplikat
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const kodeKasir =
            typeof body.kodeKasir === "string"
                ? body.kodeKasir.trim().toUpperCase()
                : "";
        const namaKasir =
            typeof body.namaKasir === "string" ? body.namaKasir.trim() : "";
        const noTelepon =
            typeof body.noTelepon === "string" && body.noTelepon.trim()
                ? body.noTelepon.trim()
                : null;
        const statusAktif =
            typeof body.statusAktif === "boolean" ? body.statusAktif : true;

        if (!kodeKasir) {
            return NextResponse.json(
                { message: "Kode kasir wajib diisi." },
                { status: 400 }
            );
        }

        if (!namaKasir) {
            return NextResponse.json(
                { message: "Nama kasir wajib diisi." },
                { status: 400 }
            );
        }

        const existingCashier = await prisma.kasir.findUnique({
            where: { kodeKasir },
        });

        if (existingCashier) {
            return NextResponse.json(
                { message: `Kode kasir "${kodeKasir}" sudah terdaftar.` },
                { status: 409 }
            );
        }

        const cashier = await prisma.kasir.create({
            data: {
                kodeKasir,
                namaKasir,
                noTelepon,
                statusAktif,
            },
        });

        return NextResponse.json(cashier, { status: 201 });
    } catch (error) {
        console.error("POST cashiers error:", error);

        if (getPrismaErrorCode(error) === "P2002") {
            return NextResponse.json(
                { message: "Kode kasir sudah terdaftar." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { message: "Gagal menambahkan data kasir" },
            { status: 400 }
        );
    }
}
