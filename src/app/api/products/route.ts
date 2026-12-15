
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizePermanentProductImagePath } from "@/lib/productImageStorage";

// GET: Mengambil seluruh produk yang belum dihapus (soft delete: isDeleted = false)
// Untuk transaksi baru (?activeOnly=true atau ?forTransaction=true), produk dengan kategori terhapus juga dikecualikan.
export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const activeOnly = url.searchParams.get("activeOnly") === "true";
        const forTransaction = url.searchParams.get("forTransaction") === "true";
        const excludeDeletedCategory =
            url.searchParams.get("excludeDeletedCategory") === "true";

        const products = await prisma.produk.findMany({
            where: {
                isDeleted: false,
                ...(activeOnly || forTransaction
                    ? {
                          statusAktif: true,
                          kategori: { isDeleted: false },
                      }
                    : excludeDeletedCategory
                      ? { kategori: { isDeleted: false } }
                      : {}),
            },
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

        const categoryId = Number(idKategori);
        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return NextResponse.json(
                { message: "Kategori produk tidak valid" },
                { status: 400 }
            );
        }

        const targetCategory = await prisma.kategori.findUnique({
            where: { idKategori: categoryId },
            select: { idKategori: true, isDeleted: true },
        });
        if (!targetCategory || targetCategory.isDeleted) {
            return NextResponse.json(
                {
                    message:
                        "Kategori tidak ditemukan atau sudah dihapus. Pilih kategori yang aktif.",
                },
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
                idKategori: categoryId,
                kodeProduk: kodeProduk.trim().toUpperCase(),
                namaProduk: namaProduk.trim(),
                merek: merek?.trim() || null,
                satuan: satuan.trim(),
                hargaJual: harga,
                jumlahStok: stok,
                stokMinimum: minimum,
                statusAktif: typeof statusAktif === "boolean" ? statusAktif : true,
                isDeleted: false,
                gambarProduk: dbImage,
            },
            include: {
                kategori: true,
            },
        });

        return NextResponse.json(product, { status: 201 });
    } catch (error) {
        console.error("POST products error:", error);

        const errorCode =
            typeof error === "object" && error !== null && "code" in error
                ? (error as { code?: unknown }).code
                : undefined;

        if (errorCode === "P2002") {
            return NextResponse.json(
                {
                    message:
                        "Kode produk sudah pernah digunakan. Gunakan kode produk yang berbeda.",
                },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { message: "Gagal menambahkan produk. Periksa kode produk dan kategori." },
            { status: 400 }
        );
    }
}
