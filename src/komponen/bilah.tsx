import { WARNA_SENTIMEN, type Sentimen } from "@/lib/aspek";

export type Cacah = { positif: number; netral: number; negatif: number };

export function Bilah({ cacah, tinggi = 8 }: { cacah: Cacah; tinggi?: number }) {
  const total = cacah.positif + cacah.netral + cacah.negatif;
  if (total === 0) {
    return <div className="w-full rounded-full bg-permukaan" style={{ height: tinggi }} />;
  }

  const bagian: [Sentimen, number][] = [
    ["positif", cacah.positif],
    ["netral", cacah.netral],
    ["negatif", cacah.negatif],
  ];

  return (
    <div className="flex w-full gap-[2px] overflow-hidden rounded-full" style={{ height: tinggi }}>
      {bagian.map(([nama, jumlah]) =>
        jumlah === 0 ? null : (
          <div
            key={nama}
            title={`${nama}: ${jumlah}`}
            className="rounded-full"
            style={{ width: `${(jumlah / total) * 100}%`, background: WARNA_SENTIMEN[nama] }}
          />
        ),
      )}
    </div>
  );
}

export function Lencana({
  sentimen,
  anak,
  ukuran = "biasa",
}: {
  sentimen: Sentimen;
  anak: string;
  ukuran?: "biasa" | "kecil";
}) {
  const gaya: Record<Sentimen, string> = {
    positif: "border-positif/25 text-positif bg-positif/[0.06]",
    netral: "border-garis text-redup bg-permukaan",
    negatif: "border-negatif/25 text-negatif bg-negatif/[0.06]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${gaya[sentimen]} ${
        ukuran === "kecil" ? "px-2 py-[2px] text-[11px]" : "px-2.5 py-[4px] text-[12px]"
      }`}
    >
      <span
        aria-hidden
        className="h-[6px] w-[6px] shrink-0 rounded-full"
        style={{ background: WARNA_SENTIMEN[sentimen] }}
      />
      {anak}
    </span>
  );
}

export function Cincin({ nilai, ukuran = 56 }: { nilai: number; ukuran?: number }) {
  const tebal = 5;
  const jari = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * jari;
  const warna = nilai >= 0.7 ? WARNA_SENTIMEN.positif : nilai >= 0.45 ? "#9a6b12" : WARNA_SENTIMEN.negatif;

  return (
    <svg width={ukuran} height={ukuran} viewBox={`0 0 ${ukuran} ${ukuran}`} className="shrink-0">
      <circle
        cx={ukuran / 2}
        cy={ukuran / 2}
        r={jari}
        fill="none"
        stroke="#eeeef0"
        strokeWidth={tebal}
      />
      <circle
        cx={ukuran / 2}
        cy={ukuran / 2}
        r={jari}
        fill="none"
        stroke={warna}
        strokeWidth={tebal}
        strokeLinecap="round"
        strokeDasharray={`${keliling * nilai} ${keliling}`}
        transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="angka"
        fontSize={ukuran * 0.28}
        fontWeight={600}
        fill="#1d1d1f"
      >
        {Math.round(nilai * 100)}
      </text>
    </svg>
  );
}

export function Bintang({ nilai }: { nilai: number }) {
  return (
    <span className="inline-flex items-center gap-[3px]" title={`${nilai.toFixed(1)} dari 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 20 20" aria-hidden>
          <path
            d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z"
            fill={i <= Math.round(nilai) ? "#1d1d1f" : "#e3e3e6"}
          />
        </svg>
      ))}
    </span>
  );
}

export function GrafikTren({ data }: { data: { minggu: string; negatif: number }[] }) {
  if (data.length < 2) return null;

  const lebar = 720;
  const tinggi = 200;
  const sisiKiri = 8;
  const puncak = Math.max(1, ...data.map((d) => d.negatif));

  const titik = data.map((d, i) => ({
    x: sisiKiri + (i / (data.length - 1)) * (lebar - sisiKiri * 2),
    y: tinggi - 24 - (d.negatif / puncak) * (tinggi - 48),
    nilai: d.negatif,
  }));

  const garis = titik.map((t, i) => `${i === 0 ? "M" : "L"}${t.x.toFixed(1)} ${t.y.toFixed(1)}`).join(" ");
  const isi = `${garis} L${titik[titik.length - 1].x.toFixed(1)} ${tinggi} L${titik[0].x.toFixed(1)} ${tinggi} Z`;

  return (
    <svg viewBox={`0 0 ${lebar} ${tinggi}`} className="h-auto w-full" role="img">
      <defs>
        <linearGradient id="isiTren" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c0342c" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#c0342c" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((p) => (
        <line
          key={p}
          x1={0}
          x2={lebar}
          y1={tinggi - 24 - p * (tinggi - 48)}
          y2={tinggi - 24 - p * (tinggi - 48)}
          stroke="#eeeef0"
          strokeWidth="1"
        />
      ))}

      <path d={isi} fill="url(#isiTren)" />
      <path d={garis} fill="none" stroke="#c0342c" strokeWidth="2" strokeLinejoin="round" />

      {titik.map((t, i) => (
        <g key={i}>
          <circle cx={t.x} cy={t.y} r="3.5" fill="#ffffff" stroke="#c0342c" strokeWidth="2" />
          <text
            x={t.x}
            y={t.y - 12}
            textAnchor="middle"
            fontSize="11"
            fill="#6e6e73"
            className="angka"
          >
            {t.nilai}
          </text>
        </g>
      ))}
    </svg>
  );
}
