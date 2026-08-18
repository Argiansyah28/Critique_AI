export function bacaCsv(isi: string): Record<string, string>[] {
  const baris: string[][] = [];
  let sel = "";
  let kolom: string[] = [];
  let dalamKutip = false;

  const teks = isi.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < teks.length; i += 1) {
    const huruf = teks[i];

    if (dalamKutip) {
      if (huruf === '"' && teks[i + 1] === '"') {
        sel += '"';
        i += 1;
      } else if (huruf === '"') {
        dalamKutip = false;
      } else {
        sel += huruf;
      }
      continue;
    }

    if (huruf === '"') dalamKutip = true;
    else if (huruf === ",") {
      kolom.push(sel);
      sel = "";
    } else if (huruf === "\n") {
      kolom.push(sel);
      baris.push(kolom);
      kolom = [];
      sel = "";
    } else sel += huruf;
  }

  if (sel !== "" || kolom.length > 0) {
    kolom.push(sel);
    baris.push(kolom);
  }

  const isiBaris = baris.filter((b) => b.some((s) => s.trim() !== ""));
  if (isiBaris.length < 2) return [];

  const judul = isiBaris[0].map((j) => j.trim().toLowerCase());
  return isiBaris.slice(1).map((b) => {
    const objek: Record<string, string> = {};
    judul.forEach((nama, i) => {
      objek[nama] = (b[i] ?? "").trim();
    });
    return objek;
  });
}
