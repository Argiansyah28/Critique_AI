import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { analisisUlasan, namaModel } from "@/lib/ai";
import { hitungMetrik, type Label } from "@/lib/metrik";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const UKURAN_BATCH = 10;
const SERENTAK = 3;

export async function GET() {
  try {
    const riwayat = await sql`
      select id, model, jumlah_kasus, f1_makro, f1_makro_deteksi, akurasi_sentimen,
             latency_p95, dibuat_pada
      from run_evaluasi
      order by id desc
      limit 8`;
    return NextResponse.json({ riwayat });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const uji = await sql<{ id: number; teks: string; label: Label[] }>`
      select id, teks, label from ulasan_uji order by id`;

    if (uji.length === 0) {
      return NextResponse.json({ pesan: "Belum ada ulasan uji. Jalankan npm run db." }, { status: 400 });
    }

    const kelompok: typeof uji[] = [];
    for (let i = 0; i < uji.length; i += UKURAN_BATCH) {
      kelompok.push(uji.slice(i, i + UKURAN_BATCH));
    }

    const prediksi = new Map<number, Label[]>();
    const latency: number[] = [];

    for (let i = 0; i < kelompok.length; i += SERENTAK) {
      const gelombang = kelompok.slice(i, i + SERENTAK);
      await Promise.all(
        gelombang.map(async (isi) => {
          const mulai = Date.now();
          const hasil = await analisisUlasan(isi.map((u) => u.teks));
          latency.push(Date.now() - mulai);
          hasil.forEach((h) => {
            const kasus = isi[h.indeks];
            if (kasus) prediksi.set(kasus.id, h.aspek.map(({ nama, sentimen }) => ({ nama, sentimen })));
          });
        }),
      );
    }

    const kasus = uji.map((u) => ({
      acuan: u.label,
      prediksi: prediksi.get(u.id) ?? [],
    }));

    const metrik = hitungMetrik(kasus, latency);

    await sql`
      insert into run_evaluasi
        (model, jumlah_kasus, f1_makro, f1_makro_deteksi, akurasi_sentimen, latency_p95, rincian)
      values (
        ${namaModel()},
        ${metrik.jumlahKasus},
        ${metrik.f1Makro},
        ${metrik.f1MakroDeteksi},
        ${metrik.akurasiSentimen},
        ${Math.round(metrik.latencyP95)},
        ${JSON.stringify(metrik.perAspek)}
      )`;

    return NextResponse.json({ model: namaModel(), ...metrik });
  } catch (galat) {
    return NextResponse.json({ pesan: (galat as Error).message }, { status: 500 });
  }
}
