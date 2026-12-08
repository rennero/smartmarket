import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizePhoneNumber, validatePhoneNumber } from "@/lib/membership";

// GET: Mengambil semua pelanggan (termasuk status membership)
export async function GET() {
    try {
        const customers = await prisma.pelanggan.findMany({
            orderBy: {
                idPelanggan: "asc",
            },
        });

        return NextResponse.json(customers);
    } catch (error) {
        console.error("GET customers error:", error);

        return NextResponse.json(
            { message: "Gagal mengambil data pelanggan" },
            { status: 500 }
        );
    }
}

// POST: Menambahkan pelanggan atau mendaftarkan member baru
export async function POST(request: Request) {
    try {
        const body = await request.json();

        const namaPelanggan = body.namaPelanggan?.trim();
        const noTelepon = body.noTelepon?.trim() || null;
        const alamat = body.alamat?.trim() || null;
        const isMember = Boolean(body.isMember);

        if (!namaPelanggan) {
            return NextResponse.json(
                { message: "Nama pelanggan wajib diisi." },
                { status: 400 }
            );
        }

        if (isMember) {
            const phoneCheck = validatePhoneNumber(noTelepon ?? "");
            if (!phoneCheck.valid) {
                return NextResponse.json(
                    { message: phoneCheck.error ?? "Nomor telepon tidak valid." },
                    { status: 400 }
                );
            }

            const normalized = normalizePhoneNumber(noTelepon ?? "");
            const existingAll = await prisma.pelanggan.findMany({
                where: {
                    noTelepon: {
                        not: null,
                    },
                },
            });

            const existingMember = existingAll.find(
                (c) =>
                    c.isMember &&
                    c.noTelepon &&
                    normalizePhoneNumber(c.noTelepon) === normalized
            );

            if (existingMember) {
                return NextResponse.json(
                    {
                        message: `Nomor telepon "${noTelepon}" sudah terdaftar atas nama member ${existingMember.namaPelanggan}.`,
                    },
                    { status: 400 }
                );
            }

            const existingNonMember = existingAll.find(
                (c) =>
                    !c.isMember &&
                    c.noTelepon &&
                    normalizePhoneNumber(c.noTelepon) === normalized
            );

            const regDate = body.tanggalDaftarMember
                ? new Date(body.tanggalDaftarMember)
                : new Date();

            if (existingNonMember) {
                const upgraded = await prisma.pelanggan.update({
                    where: { idPelanggan: existingNonMember.idPelanggan },
                    data: {
                        namaPelanggan,
                        noTelepon,
                        alamat: alamat ?? existingNonMember.alamat,
                        isMember: true,
                        tanggalDaftarMember: Number.isNaN(regDate.getTime())
                            ? new Date()
                            : regDate,
                    },
                });

                return NextResponse.json(upgraded, { status: 200 });
            }

            const createdMember = await prisma.pelanggan.create({
                data: {
                    namaPelanggan,
                    noTelepon,
                    alamat,
                    isMember: true,
                    tanggalDaftarMember: Number.isNaN(regDate.getTime())
                        ? new Date()
                        : regDate,
                },
            });

            return NextResponse.json(createdMember, { status: 201 });
        }

        const customer = await prisma.pelanggan.create({
            data: {
                namaPelanggan,
                noTelepon,
                alamat,
                isMember: false,
                tanggalDaftarMember: null,
            },
        });

        return NextResponse.json(customer, { status: 201 });
    } catch (error) {
        console.error("POST customers error:", error);

        return NextResponse.json(
            { message: "Gagal menambahkan data pelanggan" },
            { status: 400 }
        );
    }
}
