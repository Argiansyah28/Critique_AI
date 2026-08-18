export const ASPEK = [
  "baterai",
  "harga",
  "performa",
  "kamera",
  "layar",
  "pengiriman",
  "kemasan",
  "layanan",
] as const;

export const SENTIMEN = ["positif", "netral", "negatif"] as const;

export type Aspek = (typeof ASPEK)[number];
export type Sentimen = (typeof SENTIMEN)[number];

export const LABEL_ASPEK: Record<Aspek, string> = {
  baterai: "Baterai",
  harga: "Harga",
  performa: "Performa",
  kamera: "Kamera",
  layar: "Layar",
  pengiriman: "Pengiriman",
  kemasan: "Kemasan",
  layanan: "Layanan penjual",
};

export const WARNA_SENTIMEN: Record<Sentimen, string> = {
  positif: "#0F7B3E",
  netral: "#8E8E93",
  negatif: "#B3261E",
};

export function aspekValid(nilai: string): nilai is Aspek {
  return (ASPEK as readonly string[]).includes(nilai);
}

export function sentimenValid(nilai: string): nilai is Sentimen {
  return (SENTIMEN as readonly string[]).includes(nilai);
}
