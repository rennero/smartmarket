import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const saleId = Number(id);

        if (!Number.isInteger(saleId) || saleId <= 0) {
            return NextResponse.json(
                { message: "ID penjualan tidak valid" },
                { status: 400 }
            );
        }

        const sale = await prisma.penjualan.findUnique({
            where: { idPenjualan: saleId },
            include: {
                kasir: true,
                pelanggan: true,
                rincian: {
                    include: {
                        produk: {
                            include: {
                                kategori: true,
                            },
                        },
                    },
                    orderBy: {
                        idRincianPenjualan: "asc",
                    },
                },
            },
        });

        if (!sale) {
            return NextResponse.json(
                { message: "Transaksi penjualan tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(sale);
    } catch (error) {
        console.error("GET sale detail error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil rincian penjualan" },
            { status: 500 }
        );
    }
}
