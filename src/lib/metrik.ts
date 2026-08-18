import { ASPEK, type Aspek, type Sentimen } from "./aspek";

export type Label = { nama: Aspek; sentimen: Sentimen };

export type MetrikAspek = {
  aspek: Aspek;
  jumlahAcuan: number;
  presisi: number;
  recall: number;
  f1: number;
  f1Deteksi: number;
};

export type Ringkasan = {
  perAspek: MetrikAspek[];
  f1Makro: number;
  f1MakroDeteksi: number;
  akurasiSentimen: number;
  latencyP95: number;
  jumlahKasus: number;
};

function skor(tp: number, fp: number, fn: number) {
  const presisi = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = presisi + recall === 0 ? 0 : (2 * presisi * recall) / (presisi + recall);
  return { presisi, recall, f1 };
}

export function persentil(nilai: number[], p: number) {
  if (nilai.length === 0) return 0;
  const urut = [...nilai].sort((a, b) => a - b);
  const posisi = Math.min(urut.length - 1, Math.ceil((p / 100) * urut.length) - 1);
  return urut[Math.max(0, posisi)];
}

export function hitungMetrik(
  kasus: { acuan: Label[]; prediksi: Label[] }[],
  latency: number[],
): Ringkasan {
  const perAspek: MetrikAspek[] = [];
  let sentimenBenar = 0;
  let sentimenTotal = 0;

  for (const aspek of ASPEK) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tpDeteksi = 0;
    let fpDeteksi = 0;
    let fnDeteksi = 0;
    let jumlahAcuan = 0;

    for (const { acuan, prediksi } of kasus) {
      const a = acuan.find((l) => l.nama === aspek);
      const p = prediksi.find((l) => l.nama === aspek);
      if (a) jumlahAcuan += 1;

      if (a && p) {
        tpDeteksi += 1;
        sentimenTotal += 1;
        if (a.sentimen === p.sentimen) {
          tp += 1;
          sentimenBenar += 1;
        } else {
          fp += 1;
          fn += 1;
        }
      } else if (p) {
        fpDeteksi += 1;
        fp += 1;
      } else if (a) {
        fnDeteksi += 1;
        fn += 1;
      }
    }

    const utama = skor(tp, fp, fn);
    const deteksi = skor(tpDeteksi, fpDeteksi, fnDeteksi);
    perAspek.push({ aspek, jumlahAcuan, ...utama, f1Deteksi: deteksi.f1 });
  }

  const dinilai = perAspek.filter((m) => m.jumlahAcuan > 0);
  const rata = (ambil: (m: MetrikAspek) => number) =>
    dinilai.length === 0 ? 0 : dinilai.reduce((total, m) => total + ambil(m), 0) / dinilai.length;

  return {
    perAspek,
    f1Makro: rata((m) => m.f1),
    f1MakroDeteksi: rata((m) => m.f1Deteksi),
    akurasiSentimen: sentimenTotal === 0 ? 0 : sentimenBenar / sentimenTotal,
    latencyP95: persentil(latency, 95),
    jumlahKasus: kasus.length,
  };
}
