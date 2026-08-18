"use client";

import { useCallback, useEffect, useState } from "react";
import { LABEL_ASPEK, type Aspek } from "@/lib/aspek";
import { persen, waktuLengkap } from "@/lib/format";

type MetrikAspek = {
  aspek: Aspek;
  jumlahAcuan: number;
  presisi: number;
  recall: number;
  f1: number;
  f1Deteksi: number;
};

type Hasil = {
  model: string;
  perAspek: MetrikAspek[];
  f1Makro: number;
  f1MakroDeteksi: number;
  akurasiSentimen: number;
  latencyP95: number;
  jumlahKasus: number;
};

type Riwayat = {
  id: number;
  model: string;
  jumlah_kasus: number;
  f1_makro: string;
  f1_makro_deteksi: string;
  akurasi_sentimen: string;
  latency_p95: number;
  dibuat_pada: string;
};

export default function Halaman() {
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  const [berjalan, setBerjalan] = useState(false);
  const [galat, setGalat] = useState("");

  const muatRiwayat = useCallback(async () => {
    const respons = await fetch("/api/evaluasi");
    const data = await respons.json();
    if (respons.ok) setRiwayat(data.riwayat ?? []);
  }, []);

  useEffect(() => {
    muatRiwayat();
  }, [muatRiwayat]);

  async function jalankan() {
    setBerjalan(true);
    setGalat("");
    try {
      const respons = await fetch("/api/evaluasi", { method: "POST" });
      const data = await respons.json();
      if (!respons.ok) throw new Error(data.pesan);
      setHasil(data);
      muatRiwayat();
    } catch (kesalahan) {
      setGalat((kesalahan as Error).message);
    } finally {
      setBerjalan(false);
    }
  }

  const kartu = hasil
    ? [
        { label: "F1 makro", nilai: hasil.f1Makro.toFixed(2), ket: "aspek dan sentimen sama sama benar" },
        {
          label: "F1 deteksi aspek",
          nilai: hasil.f1MakroDeteksi.toFixed(2),
          ket: "aspek ditemukan, sentimen diabaikan",
        },
        {
          label: "Akurasi sentimen",
          nilai: persen(hasil.akurasiSentimen),
          ket: "dari aspek yang berhasil terdeteksi",
        },
        {
          label: "Latency p95",
          nilai: `${(hasil.latencyP95 / 1000).toFixed(1)} dtk`,
          ket: "per permintaan berisi 10 ulasan",
        },
      ]
    : [];

  return (
    <>
      <section className="bg-gelap text-white">
        <div className="wadah py-12 sm:py-16">
          <p className="mata text-white/45">Pengukuran</p>
          <h1 className="judul-sedang mt-3">Evaluasi</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-white/65">
            Sistem dijalankan ulang terhadap ulasan uji yang labelnya ditulis manusia, lalu hasilnya
            dibandingkan. Deteksi aspek dan penilaian sentimen dihitung terpisah, supaya jelas bagian
            mana yang rusak ketika skornya turun.
          </p>

          <button
            onClick={jalankan}
            disabled={berjalan}
            className="mt-8 rounded-full bg-white px-6 py-3 text-[14px] font-medium text-gelap transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {berjalan ? "Sedang menjalankan…" : "Jalankan evaluasi"}
          </button>

          {berjalan && (
            <p className="mt-4 text-[13px] text-white/50">
              Butuh sekitar 20 detik. Halaman jangan ditutup dulu.
            </p>
          )}

          {galat && (
            <p className="mt-5 max-w-2xl rounded-xl border border-white/15 bg-white/[0.04] p-4 text-[14px] text-white/80">
              {galat}
            </p>
          )}
        </div>
      </section>

      <div className="wadah">
        {hasil && (
          <>
            <section className="grid gap-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
              {kartu.map((m) => (
                <div key={m.label} className="rounded-2xl border border-garis p-6">
                  <p className="mata">{m.label}</p>
                  <p className="angka mt-3 text-[36px] leading-none font-semibold">{m.nilai}</p>
                  <p className="mt-3 text-[12px] leading-relaxed text-samar">{m.ket}</p>
                </div>
              ))}
            </section>

            <section className="border-t border-garis py-12">
              <h2 className="judul-kecil">Rincian per aspek</h2>
              <p className="mt-2 text-[14px] text-redup">
                {hasil.jumlahKasus} ulasan uji · model {hasil.model}
              </p>

              <div className="geser-kanan mt-6">
                <table className="w-full min-w-[640px] text-[14px]">
                  <thead>
                    <tr className="border-b border-garis text-left">
                      <th className="pb-3 font-medium">Aspek</th>
                      <th className="pb-3 text-right font-medium">Acuan</th>
                      <th className="pb-3 text-right font-medium">Presisi</th>
                      <th className="pb-3 text-right font-medium">Recall</th>
                      <th className="pb-3 text-right font-medium">F1</th>
                      <th className="pb-3 text-right font-medium">F1 deteksi</th>
                      <th className="w-[160px] pb-3 pl-6 font-medium">Sebaran F1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis">
                    {hasil.perAspek.map((a) => (
                      <tr key={a.aspek} className={a.jumlahAcuan === 0 ? "text-samar" : ""}>
                        <td className="py-3.5">{LABEL_ASPEK[a.aspek]}</td>
                        <td className="angka py-3.5 text-right">{a.jumlahAcuan}</td>
                        <td className="angka py-3.5 text-right">{a.presisi.toFixed(2)}</td>
                        <td className="angka py-3.5 text-right">{a.recall.toFixed(2)}</td>
                        <td className="angka py-3.5 text-right font-semibold">{a.f1.toFixed(2)}</td>
                        <td className="angka py-3.5 text-right">{a.f1Deteksi.toFixed(2)}</td>
                        <td className="py-3.5 pl-6">
                          <div className="h-[6px] w-full overflow-hidden rounded-full bg-permukaan">
                            <div
                              className="h-full rounded-full bg-tinta/70"
                              style={{ width: `${a.f1 * 100}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <section className="border-t border-garis py-12">
          <h2 className="judul-kecil">Riwayat</h2>
          <p className="mt-2 text-[14px] text-redup">
            Setiap kali prompt atau model diganti, jalankan lagi dan bandingkan barisnya.
          </p>

          {riwayat.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-garis p-8 text-center text-[14px] text-samar">
              Belum ada evaluasi yang tersimpan.
            </p>
          ) : (
            <div className="geser-kanan mt-6">
              <table className="w-full min-w-[720px] text-[14px]">
                <thead>
                  <tr className="border-b border-garis text-left">
                    <th className="pb-3 font-medium">Waktu</th>
                    <th className="pb-3 font-medium">Model</th>
                    <th className="pb-3 text-right font-medium">Kasus</th>
                    <th className="pb-3 text-right font-medium">F1 makro</th>
                    <th className="pb-3 text-right font-medium">F1 deteksi</th>
                    <th className="pb-3 text-right font-medium">Sentimen</th>
                    <th className="pb-3 text-right font-medium">p95</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {riwayat.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3.5">{waktuLengkap(r.dibuat_pada)}</td>
                      <td className="py-3.5 text-redup">{r.model}</td>
                      <td className="angka py-3.5 text-right">{r.jumlah_kasus}</td>
                      <td className="angka py-3.5 text-right font-semibold">
                        {Number(r.f1_makro).toFixed(2)}
                      </td>
                      <td className="angka py-3.5 text-right">
                        {Number(r.f1_makro_deteksi).toFixed(2)}
                      </td>
                      <td className="angka py-3.5 text-right">
                        {persen(Number(r.akurasi_sentimen))}
                      </td>
                      <td className="angka py-3.5 text-right">
                        {(r.latency_p95 / 1000).toFixed(1)} dtk
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
