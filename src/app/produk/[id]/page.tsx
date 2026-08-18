import Link from "next/link";
import { notFound } from "next/navigation";
import { Bilah, Bintang, Cincin, Lencana } from "@/komponen/bilah";
import { LABEL_ASPEK, aspekValid } from "@/lib/aspek";
import { aspekProduk, produkSatu, ulasanProduk } from "@/lib/kueri";
import { rupiah, tanggalPendek } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aspek?: string }>;
};

export default async function Halaman({ params, searchParams }: Props) {
  const { id } = await params;
  const { aspek: dipilihMentah } = await searchParams;

  const produk = await produkSatu(id);
  if (!produk) notFound();

  const dipilih = dipilihMentah && aspekValid(dipilihMentah) ? dipilihMentah : null;
  const [aspek, ulasan] = await Promise.all([aspekProduk(id), ulasanProduk(id)]);

  const tersaring = dipilih ? ulasan.filter((u) => u.aspek.some((a) => a.nama === dipilih)) : ulasan;
  const total = aspek.reduce((n, a) => n + a.positif + a.netral + a.negatif, 0);
  const positif = aspek.reduce((n, a) => n + a.positif, 0);

  return (
    <>
      <section className="bg-gelap text-white">
        <div className="wadah py-10 sm:py-14">
          <Link href="/" className="text-[13px] text-white/50 transition-colors hover:text-white">
            ← Semua produk
          </Link>

          <div className="mt-7 flex flex-wrap items-end justify-between gap-8">
            <div className="min-w-0">
              <p className="mata text-white/45">{produk.kategori}</p>
              <h1 className="judul-sedang mt-3 max-w-2xl">{produk.nama}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-white/60">
                <span className="angka">{rupiah(produk.harga)}</span>
                {produk.rating !== null && (
                  <span className="flex items-center gap-2">
                    <Bintang nilai={produk.rating} />
                    <span className="angka">{produk.rating.toFixed(1)}</span>
                  </span>
                )}
                <span className="angka">{produk.ulasan} ulasan</span>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/12 bg-white/[0.04] px-6 py-4">
              <div className="rounded-full bg-white p-1">
                <Cincin nilai={total === 0 ? 0 : positif / total} ukuran={52} />
              </div>
              <div>
                <p className="mata text-white/45">Penilaian positif</p>
                <p className="angka mt-1 text-[13px] text-white/70">
                  dari {total} penyebutan aspek
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wadah grid gap-10 py-12 lg:grid-cols-[minmax(280px,360px)_1fr] lg:gap-16">
        <div>
          <h2 className="judul-kecil">Aspek yang dibicarakan</h2>
          <p className="mt-2 text-[14px] text-redup">
            Pilih satu untuk menyaring daftar ulasan di sebelahnya.
          </p>

          {dipilih && (
            <Link
              href={`/produk/${produk.id}`}
              className="mt-4 inline-block rounded-full border border-garis px-4 py-1.5 text-[13px] text-redup transition-colors hover:border-tinta/30 hover:text-tinta"
            >
              Hapus saringan
            </Link>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {aspek.length === 0 && (
              <p className="text-[14px] text-samar">Belum ada aspek yang terdeteksi.</p>
            )}
            {aspek.map((a) => {
              const jumlah = a.positif + a.netral + a.negatif;
              const aktif = dipilih === a.aspek;
              return (
                <Link
                  key={a.aspek}
                  href={aktif ? `/produk/${produk.id}` : `/produk/${produk.id}?aspek=${a.aspek}`}
                  className={`block rounded-2xl border p-4 transition-colors ${
                    aktif
                      ? "border-tinta bg-permukaan"
                      : "border-garis hover:border-tinta/25 hover:bg-permukaan/60"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[14px] font-medium">{LABEL_ASPEK[a.aspek]}</span>
                    <span className="angka text-[12px] text-redup">{jumlah}×</span>
                  </div>
                  <div className="mt-3">
                    <Bilah cacah={a} />
                  </div>
                  <p className="angka mt-2.5 text-[12px] text-samar">
                    {a.positif} positif · {a.netral} netral · {a.negatif} negatif
                  </p>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="judul-kecil">
              {dipilih
                ? `Ulasan yang menyebut ${LABEL_ASPEK[dipilih].toLowerCase()}`
                : "Semua ulasan"}
            </h2>
            <span className="angka text-[13px] text-samar">{tersaring.length} ulasan</span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            {tersaring.map((u) => (
              <article
                key={u.id}
                className="rounded-2xl border border-garis p-5 transition-colors hover:border-tinta/20 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-permukaan px-3 py-1 text-[12px] text-redup">
                    {u.sumber}
                  </span>
                  <span className="angka text-[12px] text-samar">{tanggalPendek(u.tanggal)}</span>
                </div>

                <p className="mt-4 text-[15px] leading-relaxed">{u.teks}</p>

                {u.aspek.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {u.aspek.map((a) => (
                      <Lencana
                        key={a.nama}
                        sentimen={a.sentimen}
                        anak={`${LABEL_ASPEK[a.nama]} · ${a.sentimen}`}
                        ukuran="kecil"
                      />
                    ))}
                  </div>
                )}

                {u.rating !== null && (
                  <div className="mt-4 border-t border-garis pt-3">
                    <Bintang nilai={u.rating} />
                  </div>
                )}
              </article>
            ))}

            {tersaring.length === 0 && (
              <p className="rounded-2xl border border-garis p-8 text-center text-[14px] text-samar">
                Tidak ada ulasan yang cocok.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
