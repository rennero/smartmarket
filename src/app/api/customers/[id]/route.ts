import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizePhoneNumber, validatePhoneNumber } from "@/lib/membership";

type Context = {
    params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const customerId = Number(id);

        if (!Number.isInteger(customerId) || customerId <= 0) {
            return NextResponse.json(
                { message: "ID pelanggan tidak valid" },
                { status: 400 }
            );
        }

        const existing = await prisma.pelanggan.findUnique({
            where: { idPelanggan: customerId },
        });

        if (!existing) {
            return NextResponse.json(
                { message: "Data pelanggan tidak ditemukan" },
                { status: 404 }
            );
        }

        const body = await request.json();
        const namaPelanggan = body.namaPelanggan?.trim();
        const noTelepon =
            body.noTelepon !== undefined
                ? body.noTelepon?.trim() || null
                : existing.noTelepon;
        const alamat =
            body.alamat !== undefined
                ? body.alamat?.trim() || null
                : existing.alamat;
        const nextIsMember =
            typeof body.isMember === "boolean" ? body.isMember : existing.isMember;

        if (!namaPelanggan) {
            return NextResponse.json(
                { message: "Nama pelanggan wajib diisi." },
                { status: 400 }
            );
        }

        if (nextIsMember) {
            const phoneCheck = validatePhoneNumber(noTelepon ?? "");
            if (!phoneCheck.valid) {
                return NextResponse.json(
                    { message: phoneCheck.error ?? "Nomor telepon tidak valid." },
                    { status: 400 }
                );
            }

            const normalized = normalizePhoneNumber(noTelepon ?? "");
            const otherMembers = await prisma.pelanggan.findMany({
                where: {
                    isMember: true,
                    idPelanggan: { not: customerId },
                    noTelepon: { not: null },
                },
            });

            const duplicate = otherMembers.find(
                (m) => m.noTelepon && normalizePhoneNumber(m.noTelepon) === normalized
            );

            if (duplicate) {
                return NextResponse.json(
                    {
                        message: `Nomor telepon "${noTelepon}" sudah digunakan oleh member ${duplicate.namaPelanggan}.`,
                    },
                    { status: 400 }
                );
            }
        }

        let tanggalDaftarMember = existing.tanggalDaftarMember;
        if (nextIsMember && !tanggalDaftarMember) {
            const parsed = body.tanggalDaftarMember
                ? new Date(body.tanggalDaftarMember)
                : new Date();
            tanggalDaftarMember = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
        } else if (!nextIsMember) {
            tanggalDaftarMember = null;
        }

        const updated = await prisma.pelanggan.update({
            where: { idPelanggan: customerId },
            data: {
                namaPelanggan,
                noTelepon,
                alamat,
                isMember: nextIsMember,
                tanggalDaftarMember,
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("UPDATE customer error:", error);

        return NextResponse.json(
            { message: "Gagal memperbarui data pelanggan" },
            { status: 400 }
        );
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const customerId = Number(id);

        if (!Number.isInteger(customerId) || customerId <= 0) {
            return NextResponse.json(
                { message: "ID pelanggan tidak valid" },
                { status: 400 }
            );
        }

        await prisma.pelanggan.delete({
            where: { idPelanggan: customerId },
        });

        return NextResponse.json({ message: "Data pelanggan berhasil dihapus" });
    } catch (error) {
        console.error("DELETE customer error:", error);

        return NextResponse.json(
            { message: "Gagal menghapus data pelanggan" },
            { status: 400 }
        );
    }
}
