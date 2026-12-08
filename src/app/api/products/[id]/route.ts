
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
    deleteManagedProductImageIfUnused,
    sanitizePermanentProductImagePath,
} from "@/lib/productImageStorage";

type Context = {
    params: Promise<{ id: string }>;
};

// GET PRODUK BY ID
export async function GET(
    _request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const productId = Number(id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json(
                { message: "ID produk tidak valid" },
                { status: 400 }
            );
        }

        const product = await prisma.produk.findUnique({
            where: { idProduk: productId },
            include: {
                kategori: true,
            },
        });

        if (!product) {
            return NextResponse.json(
                { message: "Produk tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(product);
    } catch (error) {
        console.error("GET product by ID error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil detail produk" },
            { status: 500 }
        );
    }
}

// UPDATE PRODUK
export async function PUT(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const productId = Number(id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json(
                { message: "ID produk tidak valid" },
                { status: 400 }
            );
        }

        const body = await request.json();

        const harga = Number(body.hargaJual);
        const stok = Number(body.jumlahStok);
        const minimum = Number(body.stokMinimum);

        if (
            !body.idKategori ||
            !body.kodeProduk?.trim() ||
            !body.namaProduk?.trim() ||
            !body.satuan?.trim() ||
            !Number.isFinite(harga) ||
            !Number.isFinite(stok) ||
            !Number.isFinite(minimum) ||
            harga < 0 ||
            stok < 0 ||
            minimum < 0
        ) {
            return NextResponse.json(
                { message: "Data produk tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.produk.findUnique({
            where: { idProduk: productId },
            select: { gambarProduk: true },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Produk tidak ditemukan" },
                { status: 404 }
            );
        }

        // Jika field gambarProduk tidak dikirim, pertahankan gambar lama di database
        let dbImage: string | null = existing.gambarProduk;
        if (Object.prototype.hasOwnProperty.call(body, "gambarProduk")) {
            const imageCheck = sanitizePermanentProductImagePath(body.gambarProduk);
            if (!imageCheck.ok) {
                return NextResponse.json(
                    { message: imageCheck.error },
                    { status: 400 }
                );
            }
            dbImage = imageCheck.value;
        }

        const product = await prisma.produk.update({
            where: { idProduk: productId },
            data: {
                idKategori: Number(body.idKategori),
                kodeProduk: body.kodeProduk.trim().toUpperCase(),
                namaProduk: body.namaProduk.trim(),
                merek: body.merek?.trim() || null,
                satuan: body.satuan.trim(),
                hargaJual: harga,
                jumlahStok: stok,
                stokMinimum: minimum,
                gambarProduk: dbImage,
                statusAktif: body.statusAktif ?? true,
            },
            include: {
                kategori: true,
            },
        });

        // Hapus file lama secara aman jika gambar diganti/dihapus dan tidak dipakai produk lain
        if (existing.gambarProduk && existing.gambarProduk !== dbImage) {
            await deleteManagedProductImageIfUnused(existing.gambarProduk, productId);
        }

        return NextResponse.json(product);
    } catch (error) {
        console.error("UPDATE product error:", error);

        return NextResponse.json(
            { message: "Gagal memperbarui produk" },
            { status: 400 }
        );
    }
}

// TOGGLE / UPDATE STATUS PRODUK
export async function PATCH(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const productId = Number(id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json(
                { message: "ID produk tidak valid" },
                { status: 400 }
            );
        }

        const body = await request.json();
        if (typeof body.statusAktif !== "boolean") {
            return NextResponse.json(
                { message: "Status aktif produk harus berupa boolean" },
                { status: 400 }
            );
        }

        const product = await prisma.produk.update({
            where: { idProduk: productId },
            data: { statusAktif: body.statusAktif },
        });

        return NextResponse.json(product);
    } catch (error) {
        console.error("PATCH product status error:", error);

        return NextResponse.json(
            { message: "Gagal mengubah status produk" },
            { status: 400 }
        );
    }
}

// NONAKTIFKAN ATAU HAPUS PRODUK
export async function DELETE(
    request: Request,
    { params }: Context
) {
    try {
        const { id } = await params;
        const productId = Number(id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json(
                { message: "ID produk tidak valid" },
                { status: 400 }
            );
        }

        const url = new URL(request.url);
        const hardDelete = url.searchParams.get("hard") === "true";

        if (hardDelete) {
            const [purchaseRefCount, saleRefCount] = await Promise.all([
                prisma.rincianPembelian.count({ where: { idProduk: productId } }),
                prisma.rincianPenjualan.count({ where: { idProduk: productId } }),
            ]);

            if (purchaseRefCount > 0 || saleRefCount > 0) {
                return NextResponse.json(
                    {
                        message:
                            "Produk tidak dapat dihapus karena sudah tercatat pada transaksi. Nonaktifkan produk sebagai gantinya.",
                    },
                    { status: 400 }
                );
            }

            const deleted = await prisma.produk.delete({
                where: { idProduk: productId },
                select: { gambarProduk: true },
            });

            await deleteManagedProductImageIfUnused(deleted.gambarProduk);

            return NextResponse.json({
                message: "Produk berhasil dihapus permanen",
            });
        }

        const product = await prisma.produk.update({
            where: { idProduk: productId },
            data: { statusAktif: false },
        });

        return NextResponse.json({
            message: "Produk berhasil dinonaktifkan",
            product,
        });
    } catch (error) {
        console.error("DELETE product error:", error);

        return NextResponse.json(
            { message: "Gagal memproses penghapusan produk" },
            { status: 400 }
        );
    }
}
