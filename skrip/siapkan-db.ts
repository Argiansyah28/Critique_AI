import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { join } from "node:path";

config({ path: ".env.local" });

import { sql } from "../src/lib/db";

type Produk = { id: string; nama: string; kategori: string; harga: number };
type Ulasan = { produk_id: string; teks: string; rating: number; tanggal: string; sumber: string };
type Uji = { teks: string; label: unknown };

function muat<T>(nama: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "data", nama), "utf8"));
}

async function buatTabel() {
  await sql`
    create table if not exists produk (
      id text primary key,
      nama text not null,
      kategori text not null,
      harga bigint not null
    )`;

  await sql`
    create table if not exists ulasan (
      id serial primary key,
      produk_id text not null references produk(id) on delete cascade,
      teks text not null,
      rating int,
      tanggal date not null,
      sumber text not null,
      dianalisis boolean not null default false,
      dibuat_pada timestamptz not null default now()
    )`;

  await sql`
    create table if not exists aspek_ulasan (
      id serial primary key,
      ulasan_id int not null references ulasan(id) on delete cascade,
      aspek text not null,
      sentimen text not null,
      kutipan text not null
    )`;

  await sql`
    create table if not exists ulasan_uji (
      id serial primary key,
      teks text not null,
      label jsonb not null
    )`;

  await sql`
    create table if not exists run_evaluasi (
      id serial primary key,
      model text not null,
      jumlah_kasus int not null,
      f1_makro numeric not null,
      f1_makro_deteksi numeric not null,
      akurasi_sentimen numeric not null,
      latency_p95 int not null,
      rincian jsonb not null,
      dibuat_pada timestamptz not null default now()
    )`;

  await sql`create index if not exists idx_ulasan_produk on ulasan (produk_id)`;
  await sql`create index if not exists idx_aspek_ulasan on aspek_ulasan (ulasan_id)`;
  await sql`create index if not exists idx_aspek_nama on aspek_ulasan (aspek)`;
}

async function kosongkan() {
  await sql`truncate aspek_ulasan, ulasan, ulasan_uji, run_evaluasi, produk restart identity cascade`;
}

async function isiData() {
  const produk = muat<Produk[]>("produk.json");
  const ulasan = muat<Ulasan[]>("ulasan.json");
  const uji = muat<Uji[]>("uji.json");

  await sql`
    insert into produk (id, nama, kategori, harga)
    select * from unnest(
      ${produk.map((p) => p.id)}::text[],
      ${produk.map((p) => p.nama)}::text[],
      ${produk.map((p) => p.kategori)}::text[],
      ${produk.map((p) => p.harga)}::bigint[]
    )
    on conflict (id) do nothing`;

  await sql`
    insert into ulasan (produk_id, teks, rating, tanggal, sumber)
    select * from unnest(
      ${ulasan.map((u) => u.produk_id)}::text[],
      ${ulasan.map((u) => u.teks)}::text[],
      ${ulasan.map((u) => u.rating)}::int[],
      ${ulasan.map((u) => u.tanggal)}::date[],
      ${ulasan.map((u) => u.sumber)}::text[]
    )`;

  await sql`
    insert into ulasan_uji (teks, label)
    select * from unnest(
      ${uji.map((u) => u.teks)}::text[],
      ${uji.map((u) => JSON.stringify(u.label))}::jsonb[]
    )`;

  return { produk: produk.length, ulasan: ulasan.length, uji: uji.length };
}

async function jalankan() {
  const ulang = process.argv.includes("--ulang");

  await buatTabel();
  console.log("Tabel siap.");

  if (ulang) {
    await kosongkan();
    console.log("Data lama dihapus.");
  }

  const [{ jumlah }] = await sql<{ jumlah: string }>`select count(*)::text as jumlah from ulasan`;
  if (Number(jumlah) > 0) {
    console.log(`Sudah ada ${jumlah} ulasan di database. Jalankan "npm run db -- --ulang" untuk mengisi ulang.`);
    return;
  }

  const hasil = await isiData();
  console.log(`Terisi: ${hasil.produk} produk, ${hasil.ulasan} ulasan, ${hasil.uji} ulasan uji.`);
  console.log('Langkah berikutnya: jalankan "npm run dev", buka /impor, lalu klik "Analisis ulasan tertunda".');
}

jalankan().catch((galat) => {
  console.error("Gagal:", galat.message);
  process.exit(1);
});
