import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

export async function GET(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const categoryId = Number(id);

        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return NextResponse.json(
                { message: "ID kategori tidak valid" },
                { status: 400 }
            );
        }

        const url = new URL(request.url);
        const includeDeleted = url.searchParams.get("includeDeleted") === "true";

        const category = await prisma.kategori.findUnique({
            where: { idKategori: categoryId },
            include: {
                _count: {
                    select: {
                        produk: {
                            where: { isDeleted: false },
                        },
                    },
                },
            },
        });

        if (!category || (category.isDeleted && !includeDeleted)) {
            return NextResponse.json(
                { message: "Kategori tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(category);
    } catch (error) {
        console.error("GET category by ID error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil detail kategori" },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const categoryId = Number(id);
        const body = await request.json();

        if (
            !Number.isInteger(categoryId) ||
            categoryId <= 0 ||
            !body.namaKategori?.trim()
        ) {
            return NextResponse.json(
                { message: "Data kategori tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kategori.findUnique({
            where: { idKategori: categoryId },
            select: { idKategori: true, isDeleted: true },
        });

        if (!existing || existing.isDeleted) {
            return NextResponse.json(
                { message: "Kategori tidak ditemukan atau sudah dihapus" },
                { status: 404 }
            );
        }

        const trimmedName = body.namaKategori.trim();
        const duplicateActive = await prisma.kategori.findFirst({
            where: {
                namaKategori: trimmedName,
                isDeleted: false,
                idKategori: { not: categoryId },
            },
            select: { idKategori: true, namaKategori: true },
        });

        if (duplicateActive) {
            return NextResponse.json(
                { message: `Kategori "${duplicateActive.namaKategori}" sudah terdaftar.` },
                { status: 409 }
            );
        }

        const category = await prisma.kategori.update({
            where: { idKategori: categoryId },
            data: {
                namaKategori: trimmedName,
                deskripsi: body.deskripsi?.trim() || null,
            },
        });

        return NextResponse.json(category);
    } catch (error) {
        console.error("UPDATE category error:", error);

        return NextResponse.json(
            { message: "Gagal memperbarui kategori" },
            { status: 400 }
        );
    }
}

// PATCH: Pemulihan kategori yang terhapus khusus Admin (tidak mengubah status isDeleted / statusAktif produk)
export async function PATCH(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const categoryId = Number(id);

        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return NextResponse.json(
                { message: "ID kategori tidak valid" },
                { status: 400 }
            );
        }

        const body = (await request.json().catch(() => ({}))) as {
            action?: string;
            isDeleted?: boolean;
        };

        const isRestoreRequest = body.action === "restore" || body.isDeleted === false;
        if (!isRestoreRequest) {
            return NextResponse.json(
                { message: "Aksi pembaruan kategori tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kategori.findUnique({
            where: { idKategori: categoryId },
            select: { idKategori: true, namaKategori: true, isDeleted: true },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Kategori tidak ditemukan" },
                { status: 404 }
            );
        }

        if (!existing.isDeleted) {
            return NextResponse.json(
                { message: `Kategori "${existing.namaKategori}" sudah dalam kondisi aktif.` },
                { status: 400 }
            );
        }

        const activeConflict = await prisma.kategori.findFirst({
            where: {
                namaKategori: existing.namaKategori,
                isDeleted: false,
                idKategori: { not: categoryId },
            },
            select: { idKategori: true, namaKategori: true },
        });

        if (activeConflict) {
            return NextResponse.json(
                {
                    message: `Kategori "${existing.namaKategori}" tidak dapat dipulihkan karena nama tersebut sudah digunakan oleh kategori aktif lain.`,
                },
                { status: 409 }
            );
        }

        // Hanya memulihkan flag kategori; status produk (isDeleted / statusAktif) tetap independen
        const restored = await prisma.kategori.update({
            where: { idKategori: categoryId },
            data: { isDeleted: false },
        });

        return NextResponse.json({
            message: `Kategori "${restored.namaKategori}" berhasil dipulihkan`,
            category: restored,
        });
    } catch (error) {
        console.error("PATCH restore category error:", error);

        return NextResponse.json(
            { message: "Gagal memulihkan kategori" },
            { status: 400 }
        );
    }
}

// DELETE: Soft delete kategori (isDeleted = true) tanpa menghapus produk maupun riwayat transaksi
export async function DELETE(
    _request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const categoryId = Number(id);

        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return NextResponse.json(
                { message: "ID kategori tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.kategori.findUnique({
            where: { idKategori: categoryId },
            select: { idKategori: true, namaKategori: true, isDeleted: true },
        });

        if (!existing || existing.isDeleted) {
            return NextResponse.json(
                { message: "Kategori tidak ditemukan atau sudah dihapus" },
                { status: 404 }
            );
        }

        // Hanya mengubah isDeleted kategori; record produk & relasi transaksi tetap utuh
        const category = await prisma.kategori.update({
            where: { idKategori: categoryId },
            data: { isDeleted: true },
        });

        return NextResponse.json({
            message: `Kategori "${category.namaKategori}" berhasil dihapus dari katalog aktif`,
            category,
        });
    } catch (error) {
        console.error("DELETE category error:", error);

        return NextResponse.json(
            { message: "Gagal menghapus kategori" },
            { status: 400 }
        );
    }
}
