import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Mengambil kategori aktif (default: isDeleted = false), atau terhapus (?deletedOnly=true) / semua (?includeDeleted=true)
export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const deletedOnly = url.searchParams.get("deletedOnly") === "true";
        const includeDeleted = url.searchParams.get("includeDeleted") === "true";

        const where = deletedOnly
            ? { isDeleted: true }
            : includeDeleted
              ? {}
              : { isDeleted: false };

        const categories = await prisma.kategori.findMany({
            where,
            orderBy: {
                namaKategori: "asc",
            },
            include: {
                _count: {
                    select: {
                        produk: {
                            where: {
                                isDeleted: false,
                            },
                        },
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

// POST: Menambahkan kategori baru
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

        // Validasi duplikasi hanya terhadap kategori yang masih aktif (isDeleted = false)
        const existingActive = await prisma.kategori.findFirst({
            where: {
                namaKategori,
                isDeleted: false,
            },
            select: { idKategori: true, namaKategori: true },
        });

        if (existingActive) {
            return NextResponse.json(
                { message: `Kategori "${existingActive.namaKategori}" sudah terdaftar.` },
                { status: 409 }
            );
        }

        const category = await prisma.kategori.create({
            data: {
                namaKategori,
                deskripsi: body.deskripsi?.trim() || null,
                isDeleted: false,
            },
        });

        return NextResponse.json(category, { status: 201 });
    } catch (error) {
        console.error("POST categories error:", error);

        return NextResponse.json(
            { message: "Gagal menambahkan kategori." },
            { status: 400 }
        );
    }
}
