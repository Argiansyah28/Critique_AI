import Link from "next/link";
import { Bilah, Bintang, Cincin, GrafikTren, Lencana } from "@/komponen/bilah";
import { LABEL_ASPEK } from "@/lib/aspek";
import { daftarProduk, ringkasan, sebaranAspek, sorotanKeluhan, trenMingguan } from "@/lib/kueri";
import { persen, rupiah, tanggalPendek } from "@/lib/format";

export const dynamic = "force-dynamic";

function Kosong({ judul, pesan, aksi }: { judul: string; pesan: string; aksi: string }) {
  return (
    <div className="wadah py-24">
      <div className="mx-auto max-w-lg rounded-2xl border border-garis p-8 text-center sm:p-12">
        <h2 className="judul-kecil">{judul}</h2>
        <p className="mt-3 text-[14px] text-redup">{pesan}</p>
        <Link
          href="/impor"
          className="mt-7 inline-block rounded-full bg-aksen px-5 py-2.5 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
        >
          {aksi}
        </Link>
      </div>
    </div>
  );
}

export default async function Halaman() {
  const ringkas = await ringkasan();

  if (ringkas.total === 0) {
    return (
      <Kosong
        judul="Belum ada ulasan"
        pesan="Jalankan npm run db untuk mengisi data contoh, atau unggah berkas CSV ulasanmu sendiri."
        aksi="Buka halaman impor"
      />
    );
  }

  if (ringkas.dianalisis === 0) {
    return (
      <Kosong
        judul={`${ringkas.total} ulasan menunggu dianalisis`}
        pesan="Ulasan sudah masuk database tetapi belum dibaca model. Analisis dulu supaya angkanya muncul di sini."
        aksi="Mulai analisis"
      />
    );
  }

  const [sorotan, produk, tren, sebaran] = await Promise.all([
    sorotanKeluhan(),
    daftarProduk(),
    trenMingguan(),
    sebaranAspek(),
  ]);

  const rasioNegatif = ringkas.aspek === 0 ? 0 : ringkas.negatif / ringkas.aspek;
  const teratas = sorotan[0];
  const puncakSebaran = Math.max(1, ...sebaran.map((s) => s.total));

  const kpi = [
    { label: "Ulasan terbaca", nilai: String(ringkas.dianalisis) },
    { label: "Penilaian aspek", nilai: String(ringkas.aspek) },
    { label: "Berkonotasi negatif", nilai: persen(rasioNegatif) },
    { label: "Produk dipantau", nilai: String(produk.length) },
  ];

  return (
    <>
      <section className="bg-gelap text-white">
        <div className="wadah py-14 sm:py-20">
          <div className="grid items-start gap-12 lg:grid-cols-[1.25fr_1fr] xl:gap-20">
            <div className="naik">
              <p className="mata text-white/45">Critique AI · analisis ulasan berbahasa Indonesia</p>
              <h1 className="judul-besar mt-4 max-w-3xl">
                Yang paling dikeluhkan pembeli, beserta buktinya
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-white/65 sm:text-[18px]">
                {ringkas.dianalisis} ulasan dibaca dan menghasilkan {ringkas.aspek} penilaian aspek.{" "}
                {persen(rasioNegatif)} di antaranya negatif
                {teratas
                  ? `, dan ${LABEL_ASPEK[teratas.aspek].toLowerCase()} menyumbang paling banyak`
                  : ""}
                .
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/evaluasi"
                  className="rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-gelap transition-opacity hover:opacity-90"
                >
                  Lihat skor akurasi
                </Link>
                <Link
                  href="/impor"
                  className="rounded-full border border-white/25 px-5 py-2.5 text-[14px] text-white/85 transition-colors hover:border-white/60"
                >
                  Unggah ulasan sendiri
                </Link>
              </div>
            </div>

            <div className="naik naik-2 rounded-2xl border border-white/12 bg-white/[0.04] p-6 sm:p-7">
              <p className="mata text-white/45">Tiga keluhan teratas</p>
              <div className="mt-5 space-y-5">
                {sorotan.map((s, i) => (
                  <div key={s.aspek}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[14px] font-medium">
                        <span className="angka mr-2 text-white/35">0{i + 1}</span>
                        {LABEL_ASPEK[s.aspek]}
                      </span>
                      <span className="angka text-[13px] text-white/50">{s.negatif}×</span>
                    </div>
                    <div className="mt-2.5 h-[6px] w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-white/80"
                        style={{ width: `${(s.negatif / s.total) * 100}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[12px] text-white/40">
                      {s.negatif} dari {s.total} penyebutan bernada negatif
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="wadah grid grid-cols-2 lg:grid-cols-4">
            {kpi.map((m, i) => (
              <div
                key={m.label}
                className={`py-7 lg:py-8 ${i % 2 === 1 ? "border-l border-white/10 pl-5" : ""} ${
                  i > 1 ? "border-t border-white/10 lg:border-t-0" : ""
                } lg:border-l lg:pl-8 lg:first:border-l-0 lg:first:pl-0`}
              >
                <p className="mata text-white/40">{m.label}</p>
                <p className="angka mt-2 text-[28px] font-semibold sm:text-[34px]">{m.nilai}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wadah grid gap-12 py-14 sm:py-16 xl:grid-cols-[1.5fr_1fr] xl:gap-16">
        <div>
          <h2 className="judul-sedang">Perlu perhatian</h2>
          <p className="mt-2 max-w-xl text-[15px] text-redup">
            Setiap angka di sini bisa ditelusuri sampai ke kalimat pelanggan yang menyebabkannya.
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-3 xl:grid-cols-1">
            {sorotan.map((s, i) => (
              <article
                key={s.aspek}
                className="rounded-2xl border border-garis p-6 transition-colors hover:border-tinta/25"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="angka grid h-8 w-8 place-items-center rounded-full bg-permukaan text-[13px] font-semibold">
                      {i + 1}
                    </span>
                    <h3 className="text-[17px] font-semibold tracking-tight">
                      {LABEL_ASPEK[s.aspek]}
                    </h3>
                  </div>
                  <Lencana
                    sentimen="negatif"
                    anak={`${Math.round((s.negatif / s.total) * 100)}% negatif`}
                    ukuran="kecil"
                  />
                </div>

                <div className="mt-4 h-[8px] w-full overflow-hidden rounded-full bg-permukaan">
                  <div
                    className="h-full rounded-full bg-negatif"
                    style={{ width: `${(s.negatif / s.total) * 100}%` }}
                  />
                </div>
                <p className="angka mt-2 text-[12px] text-samar">
                  {s.negatif} negatif dari {s.total} penyebutan
                </p>

                <ul className="mt-5 space-y-4 border-t border-garis pt-5">
                  {s.bukti.map((b, k) => (
                    <li key={k}>
                      <p className="text-[14px] leading-relaxed text-tinta">
                        &ldquo;{b.kutipan}&rdquo;
                      </p>
                      <p className="mt-1.5 text-[12px] text-samar">
                        <Link href={`/produk/${b.produkId}`} className="hover:text-aksen">
                          {b.produk}
                        </Link>{" "}
                        · {tanggalPendek(b.tanggal)}
                      </p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        <div>
          <h2 className="judul-sedang">Keluhan per minggu</h2>
          <p className="mt-2 text-[15px] text-redup">
            Jumlah penilaian aspek bernada negatif tiap pekan.
          </p>

          <div className="mt-8 rounded-2xl border border-garis p-5 sm:p-6">
            <GrafikTren data={tren} />
            <div className="mt-3 flex justify-between text-[11px] text-samar">
              <span>{tren.length > 0 ? tanggalPendek(tren[0].minggu) : ""}</span>
              <span>{tren.length > 0 ? tanggalPendek(tren[tren.length - 1].minggu) : ""}</span>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-permukaan p-6">
            <p className="mata">Cara membaca</p>
            <p className="mt-3 text-[14px] leading-relaxed text-redup">
              Satu ulasan bisa menghasilkan beberapa penilaian. Ulasan yang memuji kamera tetapi
              mengeluhkan baterai dihitung dua kali, di dua aspek berbeda, dengan sentimen masing
              masing.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-garis bg-permukaan">
        <div className="wadah py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="judul-sedang">Sebaran seluruh aspek</h2>
              <p className="mt-2 text-[15px] text-redup">
                Berapa sering tiap aspek disebut, dan bagaimana nadanya.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-[12px] text-redup">
              <span className="flex items-center gap-1.5">
                <span className="h-[8px] w-[8px] rounded-full bg-positif" /> positif
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-[8px] w-[8px] rounded-full bg-netral" /> netral
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-[8px] w-[8px] rounded-full bg-negatif" /> negatif
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sebaran.map((s) => (
              <div key={s.aspek} className="rounded-2xl border border-garis bg-white p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[14px] font-medium">{LABEL_ASPEK[s.aspek]}</h3>
                  <span className="angka text-[13px] text-redup">{s.total}</span>
                </div>
                <div className="mt-3">
                  <Bilah cacah={s} />
                </div>
                <div className="mt-3 h-[3px] w-full rounded-full bg-permukaan">
                  <div
                    className="h-full rounded-full bg-tinta/20"
                    style={{ width: `${(s.total / puncakSebaran) * 100}%` }}
                  />
                </div>
                <p className="angka mt-3 text-[12px] text-samar">
                  {s.positif} · {s.netral} · {s.negatif}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wadah py-14 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="judul-sedang">Produk</h2>
            <p className="mt-2 text-[15px] text-redup">
              Angka di dalam cincin adalah persentase penilaian aspek yang positif.
            </p>
          </div>
          <p className="angka text-[13px] text-samar">{produk.length} produk</p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {produk.map((p) => {
            const total = p.positif + p.netral + p.negatif;
            const rasio = total === 0 ? 0 : p.positif / total;
            return (
              <Link
                key={p.id}
                href={`/produk/${p.id}`}
                className="group flex flex-col rounded-2xl border border-garis p-6 transition-all hover:-translate-y-0.5 hover:border-tinta/25 hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="mata">{p.kategori}</p>
                    <h3 className="mt-2 text-[16px] leading-snug font-semibold tracking-tight group-hover:text-aksen">
                      {p.nama}
                    </h3>
                    <p className="angka mt-1 text-[13px] text-redup">{rupiah(p.harga)}</p>
                  </div>
                  <Cincin nilai={rasio} />
                </div>

                <div className="mt-5 flex items-center gap-2">
                  {p.rating !== null && <Bintang nilai={p.rating} />}
                  <span className="angka text-[12px] text-samar">
                    {p.rating !== null ? p.rating.toFixed(1) : "—"} · {p.ulasan} ulasan
                  </span>
                </div>

                <div className="mt-4">
                  <Bilah cacah={p} />
                </div>

                <div className="mt-auto pt-5">
                  {p.keluhanUtama ? (
                    <Lencana
                      sentimen="negatif"
                      anak={`Keluhan: ${LABEL_ASPEK[p.keluhanUtama].toLowerCase()}`}
                      ukuran="kecil"
                    />
                  ) : (
                    <Lencana sentimen="netral" anak="Belum ada keluhan" ukuran="kecil" />
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
