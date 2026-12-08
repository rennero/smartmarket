
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizePermanentProductImagePath } from "@/lib/productImageStorage";

// GET: Mengambil seluruh produk
export async function GET() {
    try {
        const products = await prisma.produk.findMany({
            include: {
                kategori: true,
            },
            orderBy: {
                idProduk: "desc",
            },
        });

        return NextResponse.json(products);
    } catch (error) {
        console.error("GET products error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data produk" },
            { status: 500 }
        );
    }
}

// POST: Menambahkan produk baru
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const {
            idKategori,
            kodeProduk,
            namaProduk,
            merek,
            satuan,
            hargaJual,
            jumlahStok,
            stokMinimum,
            statusAktif,
            gambarProduk,
        } = body;

        if (
            !idKategori ||
            !kodeProduk?.trim() ||
            !namaProduk?.trim() ||
            !satuan?.trim() ||
            hargaJual == null
        ) {
            return NextResponse.json(
                { message: "Data produk wajib belum lengkap" },
                { status: 400 }
            );
        }

        const harga = Number(hargaJual);
        const stok = Number(jumlahStok ?? 0);
        const minimum = Number(stokMinimum ?? 0);

        if (
            !Number.isFinite(harga) ||
            !Number.isFinite(stok) ||
            !Number.isFinite(minimum) ||
            harga < 0 ||
            stok < 0 ||
            minimum < 0
        ) {
            return NextResponse.json(
                { message: "Harga dan stok harus berupa angka yang valid" },
                { status: 400 }
            );
        }

        const imageCheck = sanitizePermanentProductImagePath(gambarProduk);
        if (!imageCheck.ok) {
            return NextResponse.json(
                { message: imageCheck.error },
                { status: 400 }
            );
        }
        const dbImage = imageCheck.value;

        const product = await prisma.produk.create({
            data: {
                idKategori: Number(idKategori),
                kodeProduk: kodeProduk.trim().toUpperCase(),
                namaProduk: namaProduk.trim(),
                merek: merek?.trim() || null,
                satuan: satuan.trim(),
                hargaJual: harga,
                jumlahStok: stok,
                stokMinimum: minimum,
                statusAktif: typeof statusAktif === "boolean" ? statusAktif : true,
                gambarProduk: dbImage,
            },
            include: {
                kategori: true,
            },
        });

        return NextResponse.json(product, { status: 201 });
    } catch (error) {
        console.error("POST products error:", error);

        return NextResponse.json(
            { message: "Gagal menambahkan produk. Periksa kode produk dan kategori." },
            { status: 400 }
        );
    }
}
