import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const purchaseId = Number(id);

        if (!Number.isInteger(purchaseId) || purchaseId <= 0) {
            return NextResponse.json(
                { message: "ID pembelian tidak valid" },
                { status: 400 }
            );
        }

        const purchase = await prisma.pembelian.findUnique({
            where: { idPembelian: purchaseId },
            include: {
                pemasok: true,
                rincian: {
                    include: {
                        produk: {
                            include: {
                                kategori: true,
                            },
                        },
                    },
                    orderBy: {
                        idRincianPembelian: "asc",
                    },
                },
            },
        });

        if (!purchase) {
            return NextResponse.json(
                { message: "Faktur pembelian tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(purchase);
    } catch (error) {
        console.error("GET purchase detail error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil rincian pembelian" },
            { status: 500 }
        );
    }
}
