import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getPrismaErrorCode(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = (error as { code?: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}

interface PurchaseItemPayload {
    idProduk: number;
    jumlahBeli: number;
    hargaBeli: number;
}

// GET: Mengambil seluruh transaksi pembelian beserta rincian itemnya
export async function GET() {
    try {
        const purchases = await prisma.pembelian.findMany({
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
            orderBy: {
                tanggalPembelian: "desc",
            },
        });

        return NextResponse.json(purchases);
    } catch (error) {
        console.error("GET purchases error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data pembelian" },
            { status: 500 }
        );
    }
}

// POST: Menyimpan transaksi pembelian baru dan menambah stok produk secara atomik
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const idPemasok = Number(body.idPemasok);
        const noFaktur = body.noFaktur?.trim();
        const keterangan = body.keterangan?.trim() || null;
        const rawItems: unknown[] = Array.isArray(body.items) ? body.items : [];

        if (!Number.isInteger(idPemasok) || idPemasok <= 0) {
            return NextResponse.json(
                { message: "Pemasok wajib dipilih." },
                { status: 400 }
            );
        }

        if (!noFaktur) {
            return NextResponse.json(
                { message: "Nomor faktur wajib diisi." },
                { status: 400 }
            );
        }

        if (rawItems.length === 0) {
            return NextResponse.json(
                { message: "Tambahkan minimal satu produk ke daftar pembelian." },
                { status: 400 }
            );
        }

        // Gabungkan produk duplikat dalam satu faktur
        const mergedMap = new Map<number, PurchaseItemPayload>();
        for (const raw of rawItems) {
            const item = raw as Record<string, unknown>;
            const idProduk = Number(item.idProduk ?? item.id_produk);
            const jumlahBeli = Number(item.jumlahBeli ?? item.jumlah_beli);
            const hargaBeli = Number(item.hargaBeli ?? item.harga_beli);

            if (!Number.isInteger(idProduk) || idProduk <= 0) {
                return NextResponse.json(
                    { message: "ID produk pada daftar pembelian tidak valid." },
                    { status: 400 }
                );
            }
            if (!Number.isFinite(jumlahBeli) || jumlahBeli <= 0) {
                return NextResponse.json(
                    { message: "Jumlah pembelian setiap produk harus lebih dari nol." },
                    { status: 400 }
                );
            }
            if (!Number.isFinite(hargaBeli) || hargaBeli <= 0) {
                return NextResponse.json(
                    { message: "Harga beli setiap produk harus lebih dari nol." },
                    { status: 400 }
                );
            }

            const existing = mergedMap.get(idProduk);
            if (existing) {
                mergedMap.set(idProduk, {
                    idProduk,
                    jumlahBeli: existing.jumlahBeli + jumlahBeli,
                    hargaBeli,
                });
            } else {
                mergedMap.set(idProduk, { idProduk, jumlahBeli, hargaBeli });
            }
        }

        const normalizedItems = Array.from(mergedMap.values()).map((item) => ({
            ...item,
            subtotal: item.jumlahBeli * item.hargaBeli,
        }));

        const totalPembelian = normalizedItems.reduce(
            (sum, item) => sum + item.subtotal,
            0
        );

        const parsedDate = body.tanggalPembelian
            ? new Date(body.tanggalPembelian)
            : new Date();
        const tanggalPembelian = Number.isNaN(parsedDate.getTime())
            ? new Date()
            : parsedDate;

        const created = await prisma.$transaction(async (tx) => {
            const supplier = await tx.pemasok.findUnique({
                where: { idPemasok },
            });
            if (!supplier) {
                throw new Error("SUPPLIER_NOT_FOUND");
            }

            const productIds = normalizedItems.map((i) => i.idProduk);
            const foundProducts = await tx.produk.findMany({
                where: { idProduk: { in: productIds } },
                include: { kategori: true },
            });
            if (foundProducts.length !== productIds.length) {
                throw new Error("PRODUCT_NOT_FOUND");
            }
            const deletedProduct = foundProducts.find((p) => p.isDeleted);
            if (deletedProduct) {
                throw new Error(`PRODUCT_DELETED:${deletedProduct.namaProduk}`);
            }
            const deletedCatProduct = foundProducts.find((p) => p.kategori?.isDeleted);
            if (deletedCatProduct) {
                throw new Error(
                    `CATEGORY_DELETED:${deletedCatProduct.namaProduk}::${deletedCatProduct.kategori?.namaKategori ?? ""}`
                );
            }

            const purchase = await tx.pembelian.create({
                data: {
                    idPemasok,
                    noFaktur,
                    tanggalPembelian,
                    totalPembelian,
                    keterangan,
                    rincian: {
                        create: normalizedItems.map((item) => ({
                            idProduk: item.idProduk,
                            jumlahBeli: item.jumlahBeli,
                            hargaBeli: item.hargaBeli,
                            subtotal: item.subtotal,
                        })),
                    },
                },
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

            for (const item of normalizedItems) {
                await tx.produk.update({
                    where: { idProduk: item.idProduk },
                    data: {
                        jumlahStok: {
                            increment: item.jumlahBeli,
                        },
                    },
                });
            }

            return purchase;
        });

        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        console.error("POST purchases error:", error);

        if (error instanceof Error) {
            if (error.message === "SUPPLIER_NOT_FOUND") {
                return NextResponse.json(
                    { message: "Pemasok yang dipilih tidak ditemukan di database." },
                    { status: 400 }
                );
            }
            if (error.message === "PRODUCT_NOT_FOUND") {
                return NextResponse.json(
                    { message: "Salah satu produk pada faktur pembelian tidak ditemukan." },
                    { status: 400 }
                );
            }
            if (error.message.startsWith("PRODUCT_DELETED:")) {
                const deletedName = error.message.slice("PRODUCT_DELETED:".length);
                return NextResponse.json(
                    {
                        message: `Produk "${deletedName}" sudah dihapus dari katalog dan tidak dapat digunakan dalam pembelian baru.`,
                    },
                    { status: 400 }
                );
            }
            if (error.message.startsWith("CATEGORY_DELETED:")) {
                const [prodName, catName] = error.message
                    .slice("CATEGORY_DELETED:".length)
                    .split("::");
                return NextResponse.json(
                    {
                        message: `Produk "${prodName}" tidak dapat dibeli karena kategorinya ("${catName}") sudah dihapus.`,
                    },
                    { status: 400 }
                );
            }
        }

        if (getPrismaErrorCode(error) === "P2002") {
            return NextResponse.json(
                { message: "Nomor faktur sudah pernah digunakan untuk pemasok tersebut." },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { message: "Gagal menyimpan transaksi pembelian" },
            { status: 400 }
        );
    }
}
