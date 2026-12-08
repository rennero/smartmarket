import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

function getPrismaErrorCode(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = (error as { code?: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}

// GET: Mengambil detail kasir berdasarkan ID
export async function GET(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const cashierId = Number(id);

        if (!Number.isInteger(cashierId) || cashierId <= 0) {
            return NextResponse.json(
                { message: "ID kasir tidak valid" },
                { status: 400 }
            );
        }

        const cashier = await prisma.kasir.findUnique({
            where: { idKasir: cashierId },
            include: {
                _count: {
                    select: {
                        penjualan: true,
                    },
                },
            },
        });

        if (!cashier) {
            return NextResponse.json(
                { message: "Kasir tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(cashier);
    } catch (error) {
        console.error("GET cashier by ID error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil detail kasir" },
            { status: 500 }
        );
    }
}

// PUT: Mengedit data kasir dengan validasi & pencegahan duplikat kodeKasir
export async function PUT(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const cashierId = Number(id);

        if (!Number.isInteger(cashierId) || cashierId <= 0) {
            return NextResponse.json(
                { message: "ID kasir tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kasir.findUnique({
            where: { idKasir: cashierId },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Kasir tidak ditemukan" },
                { status: 404 }
            );
        }

        const body = await request.json();
        const kodeKasir =
            typeof body.kodeKasir === "string"
                ? body.kodeKasir.trim().toUpperCase()
                : "";
        const namaKasir =
            typeof body.namaKasir === "string" ? body.namaKasir.trim() : "";
        const noTelepon =
            body.noTelepon !== undefined
                ? typeof body.noTelepon === "string" && body.noTelepon.trim()
                    ? body.noTelepon.trim()
                    : null
                : existing.noTelepon;
        const statusAktif =
            typeof body.statusAktif === "boolean"
                ? body.statusAktif
                : existing.statusAktif;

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

        const duplicateCashier = await prisma.kasir.findFirst({
            where: {
                kodeKasir,
                idKasir: { not: cashierId },
            },
        });

        if (duplicateCashier) {
            return NextResponse.json(
                {
                    message: `Kode kasir "${kodeKasir}" sudah digunakan oleh kasir lain.`,
                },
                { status: 409 }
            );
        }

        const cashier = await prisma.kasir.update({
            where: { idKasir: cashierId },
            data: {
                kodeKasir,
                namaKasir,
                noTelepon,
                statusAktif,
            },
        });

        return NextResponse.json(cashier);
    } catch (error) {
        console.error("UPDATE cashier error:", error);

        if (getPrismaErrorCode(error) === "P2002") {
            return NextResponse.json(
                { message: "Kode kasir sudah digunakan oleh kasir lain." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { message: "Gagal memperbarui data kasir" },
            { status: 400 }
        );
    }
}

// PATCH: Mengubah status aktif kasir
export async function PATCH(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const cashierId = Number(id);

        if (!Number.isInteger(cashierId) || cashierId <= 0) {
            return NextResponse.json(
                { message: "ID kasir tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kasir.findUnique({
            where: { idKasir: cashierId },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Kasir tidak ditemukan" },
                { status: 404 }
            );
        }

        const body = await request.json();
        if (typeof body.statusAktif !== "boolean") {
            return NextResponse.json(
                { message: "Status aktif kasir harus berupa boolean" },
                { status: 400 }
            );
        }

        const cashier = await prisma.kasir.update({
            where: { idKasir: cashierId },
            data: { statusAktif: body.statusAktif },
        });

        return NextResponse.json(cashier);
    } catch (error) {
        console.error("PATCH cashier status error:", error);

        return NextResponse.json(
            { message: "Gagal mengubah status kasir" },
            { status: 400 }
        );
    }
}

// DELETE: Soft delete kasir dengan mengubah statusAktif menjadi false
export async function DELETE(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const cashierId = Number(id);

        if (!Number.isInteger(cashierId) || cashierId <= 0) {
            return NextResponse.json(
                { message: "ID kasir tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kasir.findUnique({
            where: { idKasir: cashierId },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Kasir tidak ditemukan" },
                { status: 404 }
            );
        }

        const cashier = await prisma.kasir.update({
            where: { idKasir: cashierId },
            data: { statusAktif: false },
        });

        return NextResponse.json({
            message: "Kasir berhasil dinonaktifkan",
            cashier,
        });
    } catch (error) {
        console.error("DEACTIVATE cashier error:", error);

        return NextResponse.json(
            { message: "Gagal menonaktifkan kasir" },
            { status: 400 }
        );
    }
}
