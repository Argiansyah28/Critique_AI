import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { analisisUlasan } from "@/lib/ai";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const UKURAN_BATCH = 8;
const BATCH_PER_PANGGILAN = 3;

async function sisaTertunda() {
  const [baris] = await sql<{ jumlah: number }>`
    select count(*)::int as jumlah from ulasan where dianalisis = false`;
  return baris.jumlah;
}

export async function GET() {
  try {
    return NextResponse.json({ sisa: await sisaTertunda() });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const tertunda = await sql<{ id: number; teks: string }>`
      select id, teks from ulasan
      where dianalisis = false
      order by id
      limit ${UKURAN_BATCH * BATCH_PER_PANGGILAN}`;

    if (tertunda.length === 0) return NextResponse.json({ diproses: 0, sisa: 0 });

    const kelompok: { id: number; teks: string }[][] = [];
    for (let i = 0; i < tertunda.length; i += UKURAN_BATCH) {
      kelompok.push(tertunda.slice(i, i + UKURAN_BATCH));
    }

    const hasil = await Promise.all(
      kelompok.map(async (isi) => {
        const analisis = await analisisUlasan(isi.map((u) => u.teks));
        return analisis.map((a) => ({ ulasanId: isi[a.indeks].id, aspek: a.aspek }));
      }),
    );

    const ulasanId: number[] = [];
    const nama: string[] = [];
    const sentimen: string[] = [];
    const kutipan: string[] = [];

    for (const baris of hasil.flat()) {
      for (const a of baris.aspek) {
        ulasanId.push(baris.ulasanId);
        nama.push(a.nama);
        sentimen.push(a.sentimen);
        kutipan.push(a.kutipan);
      }
    }

    const semuaId = tertunda.map((u) => u.id);
    await sql`delete from aspek_ulasan where ulasan_id = any(${semuaId}::int[])`;

    if (ulasanId.length > 0) {
      await sql`
        insert into aspek_ulasan (ulasan_id, aspek, sentimen, kutipan)
        select * from unnest(
          ${ulasanId}::int[],
          ${nama}::text[],
          ${sentimen}::text[],
          ${kutipan}::text[]
        )`;
    }

    await sql`update ulasan set dianalisis = true where id = any(${semuaId}::int[])`;

    return NextResponse.json({ diproses: tertunda.length, sisa: await sisaTertunda() });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}
