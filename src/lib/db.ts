import { neon } from "@neondatabase/serverless";

type Baris = Record<string, any>;

let klien: ReturnType<typeof neon> | null = null;

function koneksi() {
  if (!klien) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diisi di .env.local");
    klien = neon(url);
  }
  return klien;
}

export function sql<T = Baris>(
  potongan: TemplateStringsArray,
  ...nilai: unknown[]
): Promise<T[]> {
  return koneksi()(potongan, ...nilai) as Promise<T[]>;
}
