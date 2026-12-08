
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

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

        const category = await prisma.kategori.update({
            where: { idKategori: categoryId },
            data: {
                namaKategori: body.namaKategori.trim(),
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

        const usedCount = await prisma.produk.count({
            where: { idKategori: categoryId },
        });

        if (usedCount > 0) {
            return NextResponse.json(
                {
                    message: `Kategori tidak dapat dihapus karena masih digunakan oleh ${usedCount} produk.`,
                },
                { status: 400 }
            );
        }

        await prisma.kategori.delete({
            where: { idKategori: categoryId },
        });

        return NextResponse.json({ message: "Kategori berhasil dihapus" });
    } catch (error) {
        console.error("DELETE category error:", error);

        return NextResponse.json(
            { message: "Gagal menghapus kategori" },
            { status: 400 }
        );
    }
}
