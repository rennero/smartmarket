import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Mengambil semua pemasok
export async function GET() {
    try {
        const suppliers = await prisma.pemasok.findMany({
            orderBy: {
                idPemasok: "asc",
            },
        });

        return NextResponse.json(suppliers);
    } catch (error) {
        console.error("GET suppliers error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data pemasok" },
            { status: 500 }
        );
    }
}

// POST: Menambahkan pemasok baru
export async function POST(request: Request) {
    try {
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

        const supplier = await prisma.pemasok.create({
            data: {
                namaPemasok,
                namaKontak,
                noTelepon,
                alamat,
                email,
            },
        });

        return NextResponse.json(supplier, { status: 201 });
    } catch (error) {
        console.error("POST suppliers error:", error);

        return NextResponse.json(
            { message: "Gagal menambahkan pemasok" },
            { status: 400 }
        );
    }
}
