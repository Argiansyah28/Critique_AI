import { config } from "dotenv";

config({ path: ".env.local" });

import { daftarModel, namaModel } from "../src/lib/ai";

daftarModel()
  .then((model) => {
    console.log(`MODEL_ANALISIS saat ini: ${namaModel()}\n`);
    console.log("Model yang tersedia untuk akunmu:");
    model.forEach((m) => console.log(`  ${m}`));
    console.log("\nSalin salah satu nama di atas ke MODEL_ANALISIS di .env.local.");
    console.log("Daftar ini petunjuk, bukan jaminan. Akses sebenarnya baru terlihat saat dipanggil.");
  })
  .catch((galat) => {
    console.error("Gagal:", galat.message);
    process.exit(1);
  });
