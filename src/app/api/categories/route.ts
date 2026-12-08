
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Mengambil semua kategori
export async function GET() {
    try {
        const categories = await prisma.kategori.findMany({
            orderBy: {
                namaKategori: "asc",
            },
            include: {
                _count: {
                    select: {
                        produk: true,
                    },
                },
            },
        });

        return NextResponse.json(categories);
    } catch (error) {
        console.error("GET categories error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil kategori" },
            { status: 500 }
        );
    }
}

// POST: Menambahkan kategori
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const namaKategori = body.namaKategori?.trim();

        if (!namaKategori) {
            return NextResponse.json(
                { message: "Nama kategori wajib diisi" },
                { status: 400 }
            );
        }

        const category = await prisma.kategori.create({
            data: {
                namaKategori,
                deskripsi: body.deskripsi?.trim() || null,
            },
        });

        return NextResponse.json(category, { status: 201 });
    } catch (error) {
        console.error("POST categories error:", error);

        return NextResponse.json(
            { message: "Kategori gagal ditambahkan atau sudah tersedia" },
            { status: 400 }
        );
    }
}
