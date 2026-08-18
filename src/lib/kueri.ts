import { sql } from "./db";
import type { Aspek, Sentimen } from "./aspek";

export type Ringkas = { total: number; dianalisis: number; aspek: number; negatif: number };

export type Sorotan = {
  aspek: Aspek;
  negatif: number;
  total: number;
  bukti: { kutipan: string; produk: string; produkId: string; tanggal: string }[];
};

export type BarisProduk = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  ulasan: number;
  rating: number | null;
  positif: number;
  netral: number;
  negatif: number;
  keluhanUtama: Aspek | null;
};

export type Minggu = { minggu: string; negatif: number; total: number };

export type SebaranAspek = {
  aspek: Aspek;
  positif: number;
  netral: number;
  negatif: number;
  total: number;
};

export type UlasanBerlabel = {
  id: number;
  teks: string;
  rating: number | null;
  tanggal: string;
  sumber: string;
  aspek: { nama: Aspek; sentimen: Sentimen; kutipan: string }[];
};

export async function ringkasan(): Promise<Ringkas> {
  const [baris] = await sql<Ringkas>`
    select
      (select count(*)::int from ulasan) as total,
      (select count(*)::int from ulasan where dianalisis) as dianalisis,
      (select count(*)::int from aspek_ulasan) as aspek,
      (select count(*)::int from aspek_ulasan where sentimen = 'negatif') as negatif`;
  return baris;
}

export async function sorotanKeluhan(batas = 3): Promise<Sorotan[]> {
  const peringkat = await sql<{ aspek: Aspek; negatif: number; total: number }>`
    select aspek,
           count(*) filter (where sentimen = 'negatif')::int as negatif,
           count(*)::int as total
    from aspek_ulasan
    group by aspek
    having count(*) filter (where sentimen = 'negatif') > 0
    order by negatif desc, total desc
    limit ${batas}`;

  if (peringkat.length === 0) return [];

  const bukti = await sql<{
    aspek: Aspek;
    kutipan: string;
    produk: string;
    produk_id: string;
    tanggal: string;
  }>`
    select a.aspek, a.kutipan, p.nama as produk, p.id as produk_id,
           to_char(u.tanggal, 'YYYY-MM-DD') as tanggal
    from aspek_ulasan a
    join ulasan u on u.id = a.ulasan_id
    join produk p on p.id = u.produk_id
    where a.sentimen = 'negatif'
      and a.aspek = any(${peringkat.map((p) => p.aspek)}::text[])
      and length(a.kutipan) > 3
    order by u.tanggal desc`;

  return peringkat.map((p) => ({
    ...p,
    bukti: bukti
      .filter((b) => b.aspek === p.aspek)
      .slice(0, 2)
      .map((b) => ({
        kutipan: b.kutipan,
        produk: b.produk,
        produkId: b.produk_id,
        tanggal: b.tanggal,
      })),
  }));
}

export async function sebaranAspek(): Promise<SebaranAspek[]> {
  return sql<SebaranAspek>`
    select aspek,
           count(*) filter (where sentimen = 'positif')::int as positif,
           count(*) filter (where sentimen = 'netral')::int as netral,
           count(*) filter (where sentimen = 'negatif')::int as negatif,
           count(*)::int as total
    from aspek_ulasan
    group by aspek
    order by total desc`;
}

export async function daftarProduk(): Promise<BarisProduk[]> {
  const produk = await sql<Omit<BarisProduk, "keluhanUtama">>`
    select p.id, p.nama, p.kategori, p.harga::int as harga,
           count(distinct u.id)::int as ulasan,
           (select round(avg(rating)::numeric, 1)::float from ulasan where produk_id = p.id) as rating,
           count(a.id) filter (where a.sentimen = 'positif')::int as positif,
           count(a.id) filter (where a.sentimen = 'netral')::int as netral,
           count(a.id) filter (where a.sentimen = 'negatif')::int as negatif
    from produk p
    left join ulasan u on u.produk_id = p.id
    left join aspek_ulasan a on a.ulasan_id = u.id
    group by p.id, p.nama, p.kategori, p.harga
    order by p.nama`;

  const keluhan = await sql<{ produk_id: string; aspek: Aspek }>`
    select distinct on (u.produk_id) u.produk_id, a.aspek
    from aspek_ulasan a
    join ulasan u on u.id = a.ulasan_id
    where a.sentimen = 'negatif'
    group by u.produk_id, a.aspek
    order by u.produk_id, count(*) desc, a.aspek`;

  const peta = new Map(keluhan.map((k) => [k.produk_id, k.aspek]));
  return produk.map((p) => ({ ...p, keluhanUtama: peta.get(p.id) ?? null }));
}

export async function trenMingguan(): Promise<Minggu[]> {
  return sql<Minggu>`
    select to_char(date_trunc('week', u.tanggal), 'YYYY-MM-DD') as minggu,
           count(*) filter (where a.sentimen = 'negatif')::int as negatif,
           count(*)::int as total
    from ulasan u
    join aspek_ulasan a on a.ulasan_id = u.id
    group by 1
    order by 1`;
}

export async function produkSatu(id: string) {
  const [produk] = await sql<{
    id: string;
    nama: string;
    kategori: string;
    harga: number;
    ulasan: number;
    rating: number | null;
  }>`
    select p.id, p.nama, p.kategori, p.harga::int as harga,
           count(u.id)::int as ulasan,
           round(avg(u.rating)::numeric, 1)::float as rating
    from produk p
    left join ulasan u on u.produk_id = p.id
    where p.id = ${id}
    group by p.id, p.nama, p.kategori, p.harga`;
  return produk ?? null;
}

export async function aspekProduk(id: string) {
  return sql<{ aspek: Aspek; positif: number; netral: number; negatif: number }>`
    select a.aspek,
           count(*) filter (where a.sentimen = 'positif')::int as positif,
           count(*) filter (where a.sentimen = 'netral')::int as netral,
           count(*) filter (where a.sentimen = 'negatif')::int as negatif
    from aspek_ulasan a
    join ulasan u on u.id = a.ulasan_id
    where u.produk_id = ${id}
    group by a.aspek
    order by count(*) filter (where a.sentimen = 'negatif') desc, count(*) desc`;
}

export async function ulasanProduk(id: string): Promise<UlasanBerlabel[]> {
  return sql<UlasanBerlabel>`
    select u.id, u.teks, u.rating, u.sumber,
           to_char(u.tanggal, 'YYYY-MM-DD') as tanggal,
           coalesce(
             json_agg(
               json_build_object('nama', a.aspek, 'sentimen', a.sentimen, 'kutipan', a.kutipan)
               order by a.aspek
             ) filter (where a.id is not null),
             '[]'
           ) as aspek
    from ulasan u
    left join aspek_ulasan a on a.ulasan_id = u.id
    where u.produk_id = ${id}
    group by u.id
    order by u.tanggal desc, u.id desc`;
}
