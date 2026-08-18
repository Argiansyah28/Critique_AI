import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Masuk = { produk_id: string; teks: string; rating: string; tanggal: string; sumber: string };

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(permintaan: Request) {
  try {
    const { baris } = (await permintaan.json()) as { baris: Masuk[] };

    if (!Array.isArray(baris) || baris.length === 0) {
      return NextResponse.json({ pesan: "Berkas tidak berisi baris data." }, { status: 400 });
    }

    const produk = await sql<{ id: string }>`select id from produk`;
    const dikenal = new Set(produk.map((p) => p.id));

    const sah: Masuk[] = [];
    const ditolak: string[] = [];

    baris.forEach((b, i) => {
      const nomor = i + 2;
      if (!b.produk_id || !dikenal.has(b.produk_id)) {
        ditolak.push(`Baris ${nomor}: produk_id "${b.produk_id || "kosong"}" tidak ada di database`);
        return;
      }
      if (!b.teks || b.teks.trim().length < 3) {
        ditolak.push(`Baris ${nomor}: kolom teks kosong`);
        return;
      }
      if (!TANGGAL.test(b.tanggal)) {
        ditolak.push(`Baris ${nomor}: tanggal harus format YYYY-MM-DD`);
        return;
      }
      sah.push(b);
    });

    if (sah.length === 0) {
      return NextResponse.json(
        { pesan: "Tidak ada baris yang bisa dimasukkan.", ditolak: ditolak.slice(0, 10) },
        { status: 400 },
      );
    }

    await sql`
      insert into ulasan (produk_id, teks, rating, tanggal, sumber)
      select * from unnest(
        ${sah.map((b) => b.produk_id)}::text[],
        ${sah.map((b) => b.teks.trim())}::text[],
        ${sah.map((b) => (Number(b.rating) >= 1 && Number(b.rating) <= 5 ? Number(b.rating) : null))}::int[],
        ${sah.map((b) => b.tanggal)}::date[],
        ${sah.map((b) => b.sumber?.trim() || "Impor")}::text[]
      )`;

    return NextResponse.json({ masuk: sah.length, ditolak: ditolak.slice(0, 10) });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const produk = await sql<{ id: string; nama: string }>`
      select id, nama from produk order by nama`;
    return NextResponse.json({ produk });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}
