import { ASPEK, SENTIMEN, aspekValid, sentimenValid, type Aspek, type Sentimen } from "./aspek";

export type AspekTerdeteksi = { nama: Aspek; sentimen: Sentimen; kutipan: string };
export type HasilAnalisis = { indeks: number; aspek: AspekTerdeteksi[] };

const DASAR = "https://generativelanguage.googleapis.com/v1beta";

const SKEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      indeks: { type: "INTEGER" },
      aspek: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            nama: { type: "STRING", enum: [...ASPEK] },
            sentimen: { type: "STRING", enum: [...SENTIMEN] },
            kutipan: { type: "STRING" },
          },
          required: ["nama", "sentimen", "kutipan"],
        },
      },
    },
    required: ["indeks", "aspek"],
  },
};

const INSTRUKSI = `Kamu menganalisis ulasan produk elektronik dari marketplace Indonesia.

Bahasa ulasan sering tidak baku: singkatan (bgt, gk, udh, tp), huruf berulang (baguuus), campur bahasa Inggris, dan salah ketik. Pahami maksudnya, jangan tolak ulasan hanya karena tidak baku.

Untuk setiap ulasan, keluarkan hanya aspek yang benar-benar dibicarakan. Aspek yang diizinkan:
- baterai: daya tahan, pengisian daya, cepat habis
- harga: mahal, murah, sepadan, promo, cicilan
- performa: kecepatan, lag, panas, kapasitas, koneksi
- kamera: hasil foto, video, kualitas gambar
- layar: kecerahan, warna, ukuran, goresan pada layar
- pengiriman: kecepatan sampai, kurir, ongkir, keterlambatan
- kemasan: dus, segel, bubble wrap, kondisi barang saat tiba
- layanan: respons penjual, garansi, penukaran, keramahan

Aturan:
1. Jangan menebak aspek yang tidak disebut. Ulasan "mantap gan" tidak punya aspek apa pun, keluarkan daftar kosong.
2. Sentimen dinilai dari sudut pandang pembeli terhadap aspek itu saja, bukan keseluruhan ulasan. Satu ulasan bisa positif di satu aspek dan negatif di aspek lain.
3. Pakai netral hanya jika aspek disebut tanpa penilaian, misalnya "baterainya 4000mAh".
4. kutipan harus potongan kata yang benar-benar ada di ulasan itu, disalin persis, maksimal 12 kata.
5. Satu aspek muncul maksimal satu kali per ulasan.

Balas hanya JSON sesuai skema, tanpa penjelasan.`;

function modelAktif() {
  return process.env.MODEL_ANALISIS || "gemini-3.6-flash";
}

function kunci() {
  const nilai = process.env.GOOGLE_API_KEY;
  if (!nilai) throw new Error("GOOGLE_API_KEY belum diisi di .env.local");
  return nilai;
}

async function jeda(ms: number) {
  await new Promise((selesai) => setTimeout(selesai, ms));
}

async function panggil(isi: string, percobaan = 0): Promise<string> {
  const respons = await fetch(`${DASAR}/models/${modelAktif()}:generateContent?key=${kunci()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: INSTRUKSI }] },
      contents: [{ role: "user", parts: [{ text: isi }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: SKEMA,
      },
    }),
  });

  if (!respons.ok) {
    const pesan = await respons.text();
    const bisaDiulang = respons.status === 429 || respons.status >= 500;
    if (bisaDiulang && percobaan < 3) {
      await jeda(1500 * (percobaan + 1));
      return panggil(isi, percobaan + 1);
    }
    throw new Error(`Model ${modelAktif()} menolak permintaan (${respons.status}): ${pesan.slice(0, 300)}`);
  }

  const data = await respons.json();
  const teks = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";
  if (!teks) throw new Error("Model tidak mengembalikan teks apa pun");
  return teks;
}

function bersihkan(mentah: unknown, jumlah: number): HasilAnalisis[] {
  const hasil: HasilAnalisis[] = Array.from({ length: jumlah }, (_, i) => ({ indeks: i, aspek: [] }));
  if (!Array.isArray(mentah)) return hasil;

  for (const baris of mentah) {
    const indeks = Number(baris?.indeks);
    if (!Number.isInteger(indeks) || indeks < 0 || indeks >= jumlah) continue;

    const terpakai = new Set<string>();
    const aspek: AspekTerdeteksi[] = [];

    for (const item of Array.isArray(baris?.aspek) ? baris.aspek : []) {
      const nama = String(item?.nama ?? "").toLowerCase();
      const sentimen = String(item?.sentimen ?? "").toLowerCase();
      if (!aspekValid(nama) || !sentimenValid(sentimen) || terpakai.has(nama)) continue;
      terpakai.add(nama);
      aspek.push({ nama, sentimen, kutipan: String(item?.kutipan ?? "").slice(0, 160) });
    }

    hasil[indeks].aspek = aspek;
  }

  return hasil;
}

export async function analisisUlasan(teks: string[]): Promise<HasilAnalisis[]> {
  if (teks.length === 0) return [];
  const isi = teks.map((t, i) => `[${i}] ${t.replace(/\s+/g, " ").trim()}`).join("\n");
  const jawaban = await panggil(`Analisis ${teks.length} ulasan berikut.\n\n${isi}`);

  try {
    return bersihkan(JSON.parse(jawaban), teks.length);
  } catch {
    const awal = jawaban.indexOf("[");
    const akhir = jawaban.lastIndexOf("]");
    if (awal === -1 || akhir === -1) throw new Error("Keluaran model bukan JSON yang bisa dibaca");
    return bersihkan(JSON.parse(jawaban.slice(awal, akhir + 1)), teks.length);
  }
}

export async function daftarModel(): Promise<string[]> {
  const respons = await fetch(`${DASAR}/models?key=${kunci()}&pageSize=100`);
  if (!respons.ok) throw new Error(`Gagal mengambil daftar model (${respons.status})`);
  const data = await respons.json();
  return (data.models ?? [])
    .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m: any) => String(m.name).replace("models/", ""))
    .sort();
}

export function namaModel() {
  return modelAktif();
}
