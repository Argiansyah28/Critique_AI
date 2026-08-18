# Panduan menjalankan Critique AI

Ikuti berurutan. Setiap langkah punya cara memastikan berhasil sebelum lanjut ke langkah berikutnya.

Yang perlu kamu isi sendiri hanya **dua nilai** di berkas `.env.local`. Selebihnya sudah siap jalan.

---

## Langkah 1 — Siapkan folder project

Ekstrak berkas zip, lalu buka terminal di dalam folder `critique-ai`:

```bash
cd critique-ai
npm install
```

Berhasil kalau muncul folder `node_modules` dan tidak ada tulisan `ERR!`.

---

## Langkah 2 — Ambil DATABASE_URL dari Neon

`DATABASE_URL` adalah alamat database beserta passwordnya. Cara mendapatkannya:

1. Buka **https://neon.com**, klik **Sign up**, masuk pakai akun GitHub atau Google.
2. Setelah masuk kamu diminta membuat project. Isi:
   - **Project name**: `critique-ai`
   - **Postgres version**: biarkan bawaan
   - **Region**: pilih **Asia Pacific (Singapore)** — paling dekat dari Indonesia, jadi paling cepat
3. Klik **Create project**.
4. Kamu dibawa ke halaman project. Cari tombol **Connect** di kanan atas kotak *Connection string*.
5. Muncul teks panjang diawali `postgresql://`. Di atasnya ada dua pilihan penting:
   - Dropdown **Branch**: pilih `production`
   - Centang **Pooled connection** kalau tersedia — ini penting supaya tidak kehabisan koneksi di Vercel
6. Klik ikon salin di sebelah kanan teks tersebut.

Bentuknya kira-kira seperti ini:

```
postgresql://namauser:passwordpanjang@ep-sesuatu-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
```

> Kalau halamannya tertutup dan kamu lupa, tinggal buka lagi projectnya di dashboard Neon. Tombol **Connect** selalu ada di halaman utama project.

---

## Langkah 3 — Ambil GOOGLE_API_KEY

1. Buka **https://aistudio.google.com/apikey**
2. Masuk dengan akun Google.
3. Klik **Create API key**.
4. Kalau diminta memilih project Google Cloud, pilih **Create API key in new project**.
5. Muncul kunci diawali `AIza...`. Klik **Copy**.

> Kunci ini hanya ditampilkan penuh sekali. Kalau hilang, buat kunci baru saja — tidak ada biaya, dan kunci lama bisa dihapus.

---

## Langkah 4 — Isi berkas .env.local

Di dalam folder project ada berkas contoh bernama `.env.example`. Buat salinannya dengan nama `.env.local`:

```bash
cp .env.example .env.local
```

Kalau kamu pakai Command Prompt Windows dan `cp` tidak dikenali:

```
copy .env.example .env.local
```

Buka `.env.local` di editor, tempelkan dua nilai tadi:

```dotenv
DATABASE_URL=postgresql://... (tempel dari Neon)
GOOGLE_API_KEY=AIza... (tempel dari AI Studio)
MODEL_ANALISIS=gemini-3.6-flash
```

Aturan penulisan yang paling sering bikin gagal:

- Tidak ada spasi di kiri maupun kanan tanda `=`
- Tidak perlu tanda kutip
- Satu baris satu variabel, jangan ada baris yang terpotong

Berkas `.env.local` sudah terdaftar di `.gitignore`, jadi tidak akan ikut ter-upload ke GitHub. **Jangan pernah menempelkan isinya ke chat, screenshot, atau issue GitHub.**

---

## Langkah 5 — Pastikan nama model benar

```bash
npm run model
```

Perintah ini menampilkan daftar model yang bisa dijangkau kunci milikmu. Cari `gemini-3.6-flash` di daftar itu.

- Kalau **ada**, lanjut ke langkah berikutnya.
- Kalau **tidak ada**, salin salah satu nama dari daftar — pilih yang mengandung kata `flash`, karena paling murah dan cepat — lalu ganti baris `MODEL_ANALISIS` di `.env.local`.

Kalau perintah ini gagal dengan pesan soal API key, berarti Langkah 3 atau 4 belum benar.

> Catatan yang berguna saat interview: daftar model itu **petunjuk, bukan jaminan**. Sebuah model bisa muncul di daftar tapi tetap ditolak saat benar-benar dipanggil, karena hak akses dicek terpisah. Ujian sesungguhnya ada di Langkah 7.

---

## Langkah 6 — Buat tabel dan isi data contoh

```bash
npm run db
```

Kalau berhasil, muncul:

```
Tabel siap.
Terisi: 8 produk, 80 ulasan, 50 ulasan uji.
```

Kalau suatu saat kamu ingin mengulang dari nol:

```bash
npm run db -- --ulang
```

---

## Langkah 7 — Jalankan dan analisis

```bash
npm run dev
```

Buka **http://localhost:3000**. Halaman depan akan bilang ada 80 ulasan menunggu dianalisis.

1. Klik tombol yang muncul, atau buka **http://localhost:3000/impor**
2. Klik **Analisis ulasan tertunda**
3. Tunggu sampai bilah kemajuan penuh, sekitar 30 detik

Di sinilah kunci API benar-benar diuji. Kalau muncul pesan merah berisi kode `404` atau `permission`, berarti nama model di `MODEL_ANALISIS` tidak bisa diakses akunmu — kembali ke Langkah 5 dan ganti dengan nama lain.

Setelah selesai, buka halaman **Ringkasan**. Angka, grafik, dan kutipan sudah muncul.

---

## Langkah 8 — Jalankan evaluasi

Buka **http://localhost:3000/evaluasi**, klik **Jalankan evaluasi**, tunggu sekitar 20 detik.

Catat empat angka yang muncul. Angka inilah yang nanti kamu tulis di README dan kamu sebut saat interview. Jalankan dua sampai tiga kali untuk melihat seberapa stabil hasilnya.

---

## Langkah 9 — Naikkan ke GitHub

```bash
git init
git add .
git commit -m "Critique AI"
```

Buat repositori kosong di **https://github.com/new**, beri nama `critique-ai`, jangan centang *Add a README*. Lalu jalankan tiga baris yang ditampilkan GitHub, kira-kira:

```bash
git remote add origin https://github.com/NAMAMU/critique-ai.git
git branch -M main
git push -u origin main
```

Setelah selesai, buka repositorinya di browser dan **pastikan berkas `.env.local` tidak ada di sana**. Kalau ternyata ikut terkirim, hapus kunci di Google AI Studio dan reset password di Neon, lalu ulangi.

---

## Langkah 10 — Deploy ke Vercel

1. Buka **https://vercel.com**, klik **Sign up**, pilih **Continue with GitHub**.
2. Di dashboard klik **Add New → Project**.
3. Cari `critique-ai` di daftar repositori, klik **Import**.
4. Sebelum menekan Deploy, buka bagian **Environment Variables**. Masukkan satu per satu:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | tempel yang sama seperti di `.env.local` |
   | `GOOGLE_API_KEY` | tempel yang sama seperti di `.env.local` |
   | `MODEL_ANALISIS` | nama model yang terbukti jalan |

5. Klik **Deploy**, tunggu sekitar dua menit.
6. Kamu dapat alamat seperti `https://critique-ai.vercel.app`. Buka, dan datanya sudah ada — karena databasenya sama dengan yang kamu pakai di lokal.

> Kalau kamu mengubah nilai environment variable setelah deploy, Vercel tidak otomatis memakai yang baru. Masuk ke tab **Deployments**, klik titik tiga pada deployment teratas, pilih **Redeploy**.

---

## Langkah 11 — Screenshot dan README

Setelah situsnya hidup, ambil tiga screenshot **dari alamat Vercel**, bukan dari `localhost` — alamat `localhost` di address bar justru memberi tahu pembaca bahwa aplikasimu belum pernah jalan di luar laptopmu.

1. Halaman Ringkasan
2. Halaman detail produk dengan satu aspek terpilih
3. Halaman Evaluasi setelah dijalankan

Simpan dengan nama `ringkasan.png`, `produk.png`, `evaluasi.png` di dalam folder `docs/`, lalu:

```bash
mkdir docs
# pindahkan ketiga gambar ke dalam docs/
git add docs
git commit -m "Tambah screenshot"
git push
```

Terakhir, buka `README.md` dan ganti semua tulisan `REPLACE_WITH_YOUR_...`:

- `REPLACE_WITH_YOUR_VERCEL_URL` → alamat Vercel-mu
- `REPLACE_WITH_YOUR_REPO_URL` → alamat repositori GitHub-mu
- `REPLACE_WITH_YOUR_NUMBER` → empat angka dari halaman Evaluasi

> Tips kecil yang berpengaruh besar: ambil juga satu screenshot dari HP. Tampilan ini sudah responsif, dan menunjukkan versi mobile di README membuat pembaca yakin kamu benar-benar mengujinya, bukan cuma membuatnya terlihat bagus di satu ukuran layar.

---

## Kalau ada yang macet

| Pesan | Penyebab | Solusi |
|---|---|---|
| `DATABASE_URL belum diisi` | berkas bernama `.env` bukan `.env.local`, atau server belum di-restart | perbaiki nama berkas, hentikan `npm run dev` lalu jalankan lagi |
| `password authentication failed` | connection string tersalin sebagian | salin ulang dari tombol Connect di Neon |
| `404` atau `permission` saat analisis | nama model tidak bisa diakses akunmu | jalankan `npm run model`, ganti `MODEL_ANALISIS` |
| `429` | terlalu banyak permintaan per menit | tunggu satu menit, sistem sudah otomatis mencoba ulang 3 kali |
| Halaman depan kosong terus | ulasan sudah masuk tapi belum dianalisis | buka `/impor`, klik **Analisis ulasan tertunda** |
| Angka evaluasi berubah tiap dijalankan | wajar, model tidak sepenuhnya deterministik | jalankan 3 kali, laporkan rentangnya |
