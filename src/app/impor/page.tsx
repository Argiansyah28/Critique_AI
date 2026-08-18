"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { bacaCsv } from "@/lib/csv";

const KOLOM = ["produk_id", "teks", "rating", "tanggal", "sumber"];

const CONTOH = `produk_id,teks,rating,tanggal,sumber
iphone-15,baterainya boros banget sehari 2x charge,2,2026-08-12,Shopee
iphone-15,packing rapi sampe cepet 2 hari,5,2026-08-13,Tokopedia`;

export default function Halaman() {
  const [sisa, setSisa] = useState<number | null>(null);
  const [awal, setAwal] = useState(0);
  const [berjalan, setBerjalan] = useState(false);
  const [galat, setGalat] = useState("");
  const [kabar, setKabar] = useState("");
  const [ditolak, setDitolak] = useState<string[]>([]);
  const [produk, setProduk] = useState<{ id: string; nama: string }[]>([]);
  const berkas = useRef<HTMLInputElement>(null);

  const muatSisa = useCallback(async () => {
    const respons = await fetch("/api/analisis");
    const data = await respons.json();
    if (respons.ok) setSisa(data.sisa);
    else setGalat(data.pesan);
  }, []);

  useEffect(() => {
    muatSisa();
    fetch("/api/impor")
      .then((r) => r.json())
      .then((d) => setProduk(d.produk ?? []))
      .catch(() => setProduk([]));
  }, [muatSisa]);

  async function jalankanAnalisis() {
    setGalat("");
    setKabar("");
    setBerjalan(true);
    setAwal(sisa ?? 0);

    try {
      for (;;) {
        const respons = await fetch("/api/analisis", { method: "POST" });
        const data = await respons.json();
        if (!respons.ok) throw new Error(data.pesan);
        setSisa(data.sisa);
        if (data.sisa === 0 || data.diproses === 0) break;
      }
      setKabar("Analisis selesai. Buka halaman Ringkasan untuk melihat hasilnya.");
    } catch (kesalahan) {
      setGalat((kesalahan as Error).message);
    } finally {
      setBerjalan(false);
    }
  }

  async function unggah(file: File) {
    setGalat("");
    setKabar("");
    setDitolak([]);

    const baris = bacaCsv(await file.text());
    if (baris.length === 0) {
      setGalat("Berkas kosong atau tidak punya baris judul kolom.");
      return;
    }

    const kurang = KOLOM.filter((k) => !(k in baris[0]));
    if (kurang.length > 0) {
      setGalat(`Kolom yang belum ada: ${kurang.join(", ")}`);
      return;
    }

    const respons = await fetch("/api/impor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baris }),
    });
    const data = await respons.json();

    if (!respons.ok) {
      setGalat(data.pesan);
      setDitolak(data.ditolak ?? []);
      return;
    }

    setKabar(`${data.masuk} ulasan masuk. Jalankan analisis supaya terbaca model.`);
    setDitolak(data.ditolak ?? []);
    if (berkas.current) berkas.current.value = "";
    muatSisa();
  }

  function unduhContoh() {
    const tautan = document.createElement("a");
    tautan.href = URL.createObjectURL(new Blob([CONTOH], { type: "text/csv" }));
    tautan.download = "contoh-ulasan.csv";
    tautan.click();
    URL.revokeObjectURL(tautan.href);
  }

  const selesai = awal === 0 ? 0 : Math.min(100, ((awal - (sisa ?? 0)) / awal) * 100);

  return (
    <>
      <section className="bg-gelap text-white">
        <div className="wadah py-12 sm:py-16">
          <p className="mata text-white/45">Data masuk</p>
          <h1 className="judul-sedang mt-3">Impor ulasan</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-white/65">
            Ulasan disimpan dulu, baru dianalisis. Pemisahan ini membuat impor tetap cepat, dan
            analisis bisa diulang setelah prompt diubah tanpa memasukkan data dua kali.
          </p>
        </div>
      </section>

      <div className="wadah">
        {(galat || kabar) && (
          <div
            className={`mt-8 rounded-2xl border p-5 text-[14px] ${
              galat
                ? "border-negatif/25 bg-negatif/[0.05] text-negatif"
                : "border-positif/25 bg-positif/[0.05] text-positif"
            }`}
          >
            <p>{galat || kabar}</p>
            {ditolak.length > 0 && (
              <ul className="mt-3 space-y-1 text-[13px] text-redup">
                {ditolak.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <section className="grid gap-6 py-12 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col rounded-2xl border border-garis p-6 sm:p-8">
            <h2 className="judul-kecil">Ulasan menunggu analisis</h2>
            <p className="angka mt-5 text-[52px] leading-none font-semibold">{sisa ?? "—"}</p>

            {berjalan && (
              <div className="mt-6">
                <div className="h-[8px] w-full overflow-hidden rounded-full bg-permukaan">
                  <div
                    className="h-full rounded-full bg-aksen transition-all duration-500"
                    style={{ width: `${selesai}%` }}
                  />
                </div>
                <p className="angka mt-2 text-[12px] text-redup">
                  {awal - (sisa ?? 0)} dari {awal} selesai
                </p>
              </div>
            )}

            <button
              onClick={jalankanAnalisis}
              disabled={berjalan || sisa === 0 || sisa === null}
              className="mt-7 w-full rounded-full bg-aksen px-5 py-3 text-[14px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 sm:w-auto sm:self-start"
            >
              {berjalan ? "Sedang menganalisis…" : "Analisis ulasan tertunda"}
            </button>

            {sisa === 0 && !berjalan && (
              <p className="mt-5 text-[13px] text-redup">
                Semua ulasan sudah terbaca.{" "}
                <Link href="/" className="text-aksen">
                  Lihat ringkasan
                </Link>
              </p>
            )}

            <p className="mt-auto pt-8 text-[13px] leading-relaxed text-samar">
              Setiap permintaan menangani 24 ulasan lalu mengembalikan sisanya. Browser terus
              memanggil sampai habis, jadi berapa pun besar berkasnya tidak pernah melewati batas
              waktu server.
            </p>
          </div>

          <div className="rounded-2xl border border-garis p-6 sm:p-8">
            <h2 className="judul-kecil">Unggah berkas CSV</h2>
            <p className="mt-2 text-[14px] text-redup">
              Kolom yang dibutuhkan: {KOLOM.join(", ")}. Tanggal ditulis YYYY-MM-DD.
            </p>

            <input
              ref={berkas}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => e.target.files?.[0] && unggah(e.target.files[0])}
              className="mt-6 block w-full text-[13px] text-redup file:mr-4 file:rounded-full file:border file:border-garis file:bg-white file:px-4 file:py-2 file:text-[13px] file:text-tinta hover:file:border-tinta/30"
            />

            <button onClick={unduhContoh} className="mt-4 text-[13px] text-aksen hover:underline">
              Unduh contoh berkas
            </button>

            <div className="mt-7 border-t border-garis pt-5">
              <p className="mata">produk_id yang tersedia</p>
              <ul className="mt-4 space-y-2 text-[13px]">
                {produk.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-4">
                    <code className="rounded bg-permukaan px-2 py-0.5 text-[12px] text-tinta">
                      {p.id}
                    </code>
                    <span className="truncate text-right text-redup">{p.nama}</span>
                  </li>
                ))}
                {produk.length === 0 && (
                  <li className="text-samar">Belum ada produk. Jalankan npm run db dulu.</li>
                )}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
