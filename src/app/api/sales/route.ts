import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateMembershipDiscount } from "@/lib/membership";

interface SaleItemPayload {
    idProduk: number;
    jumlahJual: number;
}

class SaleValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "SaleValidationError";
    }
}

// GET: Mengambil seluruh transaksi penjualan beserta rincian itemnya
export async function GET() {
    try {
        const sales = await prisma.penjualan.findMany({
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
            orderBy: {
                tanggalPenjualan: "desc",
            },
        });

        return NextResponse.json(sales);
    } catch (error) {
        console.error("GET sales error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data penjualan" },
            { status: 500 }
        );
    }
}

// POST: Memproses transaksi POS (Tunai / Cash Only) dan mengurangi stok secara atomik
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const idKasir = Number(body.idKasir ?? body.id_kasir);
        const rawCustomerId = body.idPelanggan ?? body.id_pelanggan;
        const idPelanggan =
            rawCustomerId !== null && rawCustomerId !== undefined && Number(rawCustomerId) > 0
                ? Number(rawCustomerId)
                : null;
        const jumlahBayar = Number(body.jumlahBayar ?? body.jumlah_bayar);
        const membershipStatusOverride: "Active" | "Inactive" | undefined =
            body.membershipStatus === "Inactive"
                ? "Inactive"
                : body.membershipStatus === "Active"
                  ? "Active"
                  : undefined;

        const rawItems: unknown[] = Array.isArray(body.items) ? body.items : [];

        if (!Number.isInteger(idKasir) || idKasir <= 0) {
            return NextResponse.json(
                { message: "Setiap penjualan wajib memiliki petugas kasir." },
                { status: 400 }
            );
        }

        if (rawItems.length === 0) {
            return NextResponse.json(
                { message: "Keranjang kosong. Tambahkan minimal satu produk." },
                { status: 400 }
            );
        }

        if (!Number.isFinite(jumlahBayar) || jumlahBayar < 0) {
            return NextResponse.json(
                { message: "Jumlah pembayaran tidak valid." },
                { status: 400 }
            );
        }

        // Gabungkan item produk duplikat dalam satu transaksi
        const mergedMap = new Map<number, SaleItemPayload>();
        for (const raw of rawItems) {
            const item = raw as Record<string, unknown>;
            const idProduk = Number(item.idProduk ?? item.id_produk);
            const jumlahJual = Number(item.jumlahJual ?? item.jumlah_jual);

            if (!Number.isInteger(idProduk) || idProduk <= 0) {
                return NextResponse.json(
                    { message: "Terdapat produk dengan ID tidak valid di keranjang." },
                    { status: 400 }
                );
            }
            if (!Number.isFinite(jumlahJual) || jumlahJual <= 0) {
                return NextResponse.json(
                    { message: "Jumlah produk harus lebih dari nol." },
                    { status: 400 }
                );
            }

            const existing = mergedMap.get(idProduk);
            if (existing) {
                mergedMap.set(idProduk, {
                    idProduk,
                    jumlahJual: existing.jumlahJual + jumlahJual,
                });
            } else {
                mergedMap.set(idProduk, { idProduk, jumlahJual });
            }
        }

        const mergedItems = Array.from(mergedMap.values());

        const created = await prisma.$transaction(async (tx) => {
            const cashier = await tx.kasir.findUnique({
                where: { idKasir },
            });
            if (!cashier) {
                throw new SaleValidationError("Petugas kasir tidak ditemukan.");
            }
            if (!cashier.statusAktif) {
                throw new SaleValidationError(
                    "Kasir yang dipilih sedang berstatus nonaktif."
                );
            }

            const productIds = mergedItems.map((i) => i.idProduk);
            const dbProducts = await tx.produk.findMany({
                where: { idProduk: { in: productIds } },
                include: { kategori: true },
            });
            const productMap = new Map(dbProducts.map((p) => [p.idProduk, p]));

            const computedItems: Array<{
                idProduk: number;
                jumlahJual: number;
                hargaSatuan: number;
                subtotal: number;
            }> = [];

            for (const item of mergedItems) {
                const prod = productMap.get(item.idProduk);
                if (!prod) {
                    throw new SaleValidationError(
                        "Terdapat produk yang tidak ditemukan di katalog."
                    );
                }
                if (prod.isDeleted) {
                    throw new SaleValidationError(
                        `Produk "${prod.namaProduk}" sudah dihapus dari katalog dan tidak dapat digunakan dalam transaksi baru.`
                    );
                }
                if (prod.kategori?.isDeleted) {
                    throw new SaleValidationError(
                        `Produk "${prod.namaProduk}" tidak dapat dijual karena kategorinya ("${prod.kategori.namaKategori}") sudah dihapus.`
                    );
                }
                if (!prod.statusAktif) {
                    throw new SaleValidationError(
                        `Produk "${prod.namaProduk}" sedang nonaktif.`
                    );
                }
                const availableStock = Number(prod.jumlahStok);
                if (item.jumlahJual > availableStock) {
                    throw new SaleValidationError(
                        `Stok "${prod.namaProduk}" tidak mencukupi (tersedia ${availableStock} ${prod.satuan}).`
                    );
                }
                const hargaSatuan = Number(prod.hargaJual);
                computedItems.push({
                    idProduk: prod.idProduk,
                    jumlahJual: item.jumlahJual,
                    hargaSatuan,
                    subtotal: item.jumlahJual * hargaSatuan,
                });
            }

            const rawSubtotal = computedItems.reduce(
                (sum, item) => sum + item.subtotal,
                0
            );

            let membershipMeta = null;
            if (idPelanggan !== null) {
                const customer = await tx.pelanggan.findUnique({
                    where: { idPelanggan },
                });
                if (customer && customer.isMember) {
                    membershipMeta = {
                        is_member: true,
                        registration_date:
                            customer.tanggalDaftarMember?.toISOString(),
                        membership_status: membershipStatusOverride ?? ("Active" as const),
                    };
                }
            }

            const discountSummary = calculateMembershipDiscount(
                rawSubtotal,
                membershipMeta
            );
            const finalTotal = discountSummary.finalTotal;

            if (jumlahBayar < finalTotal) {
                throw new SaleValidationError(
                    "Jumlah pembayaran tidak boleh kurang dari total akhir."
                );
            }

            const kembalian = jumlahBayar - finalTotal;

            // Generate nomor struk unik harian: STR-YYYYMMDD-XXXX
            const now = new Date();
            const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
                2,
                "0"
            )}${String(now.getDate()).padStart(2, "0")}`;
            const prefix = `STR-${datePart}-`;
            const existingToday = await tx.penjualan.findMany({
                where: {
                    noStruk: {
                        startsWith: prefix,
                    },
                },
                select: {
                    noStruk: true,
                },
            });
            const existingSet = new Set(existingToday.map((s) => s.noStruk));
            let seq = existingToday.length + 1;
            let noStruk = `${prefix}${String(seq).padStart(4, "0")}`;
            while (existingSet.has(noStruk)) {
                seq += 1;
                noStruk = `${prefix}${String(seq).padStart(4, "0")}`;
            }

            const sale = await tx.penjualan.create({
                data: {
                    idKasir,
                    idPelanggan,
                    noStruk,
                    tanggalPenjualan: now,
                    totalHarga: rawSubtotal,
                    metodePembayaran: "Tunai",
                    diskonNominal: discountSummary.discountAmount,
                    totalBayar: finalTotal,
                    jumlahBayar,
                    kembalian,
                    rincian: {
                        create: computedItems.map((item) => ({
                            idProduk: item.idProduk,
                            jumlahJual: item.jumlahJual,
                            hargaSatuan: item.hargaSatuan,
                            subtotal: item.subtotal,
                        })),
                    },
                },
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

            for (const item of computedItems) {
                await tx.produk.update({
                    where: { idProduk: item.idProduk },
                    data: {
                        jumlahStok: {
                            decrement: item.jumlahJual,
                        },
                    },
                });
            }

            return sale;
        });

        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        console.error("POST sales error:", error);

        if (error instanceof SaleValidationError) {
            return NextResponse.json(
                { message: error.message },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { message: "Gagal memproses transaksi penjualan" },
            { status: 400 }
        );
    }
}
