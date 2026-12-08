import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const supplierId = Number(id);

        if (!Number.isInteger(supplierId) || supplierId <= 0) {
            return NextResponse.json(
                { message: "ID pemasok tidak valid" },
                { status: 400 }
            );
        }

        const body = await request.json();
        const namaPemasok = body.namaPemasok?.trim();
        const namaKontak = body.namaKontak?.trim() || null;
        const noTelepon = body.noTelepon?.trim();
        const alamat = body.alamat?.trim();
        const email = body.email?.trim() || null;

        if (!namaPemasok || !noTelepon || !alamat) {
            return NextResponse.json(
                { message: "Nama pemasok, nomor telepon, dan alamat wajib diisi" },
                { status: 400 }
            );
        }

        const supplier = await prisma.pemasok.update({
            where: { idPemasok: supplierId },
            data: {
                namaPemasok,
                namaKontak,
                noTelepon,
                alamat,
                email,
            },
        });

        return NextResponse.json(supplier);
    } catch (error) {
        console.error("UPDATE supplier error:", error);

        return NextResponse.json(
            { message: "Gagal memperbarui data pemasok" },
            { status: 400 }
        );
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const supplierId = Number(id);

        if (!Number.isInteger(supplierId) || supplierId <= 0) {
            return NextResponse.json(
                { message: "ID pemasok tidak valid" },
                { status: 400 }
            );
        }

        const purchaseCount = await prisma.pembelian.count({
            where: { idPemasok: supplierId },
        });

        if (purchaseCount > 0) {
            return NextResponse.json(
                {
                    message: `Pemasok tidak dapat dihapus karena masih memiliki ${purchaseCount} riwayat faktur pembelian.`,
                },
                { status: 400 }
            );
        }

        await prisma.pemasok.delete({
            where: { idPemasok: supplierId },
        });

        return NextResponse.json({ message: "Pemasok berhasil dihapus" });
    } catch (error) {
        console.error("DELETE supplier error:", error);

        return NextResponse.json(
            { message: "Gagal menghapus pemasok" },
            { status: 400 }
        );
    }
}
