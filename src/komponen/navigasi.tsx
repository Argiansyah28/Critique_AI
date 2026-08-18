"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TAUTAN = [
  { href: "/", label: "Ringkasan" },
  { href: "/impor", label: "Impor" },
  { href: "/evaluasi", label: "Evaluasi" },
];

export default function Navigasi() {
  const jalur = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-garis bg-white/85 backdrop-blur-xl">
      <nav className="wadah flex h-14 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span
            aria-hidden
            className="grid h-7 w-7 place-items-center rounded-lg bg-gelap text-[13px] font-semibold text-white"
          >
            C
          </span>
          <span className="text-[15px] font-semibold tracking-tight">Critique AI</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          {TAUTAN.map((t) => {
            const aktif = t.href === "/" ? jalur === "/" : jalur.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`rounded-full px-3 py-1.5 text-[13px] transition-colors sm:px-4 ${
                  aktif ? "bg-permukaan font-medium text-tinta" : "text-redup hover:text-tinta"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
