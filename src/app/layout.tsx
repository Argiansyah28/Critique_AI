import type { Metadata } from "next";
import Link from "next/link";
import Navigasi from "@/komponen/navigasi";
import "./globals.css";

export const metadata: Metadata = {
  title: "Critique AI — analisis ulasan produk",
  description:
    "Membaca ulasan produk berbahasa Indonesia, memisahkannya per aspek, dan menyusun daftar prioritas perbaikan beserta bukti kutipannya.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col">
        <Navigasi />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-garis bg-permukaan">
          <div className="wadah flex flex-col gap-3 py-8 text-[12px] text-samar sm:flex-row sm:items-center sm:justify-between">
            <p>Critique AI · data ulasan pada demo ini dibuat untuk keperluan peragaan.</p>
            <div className="flex gap-5">
              <Link href="/impor" className="hover:text-tinta">
                Impor
              </Link>
              <Link href="/evaluasi" className="hover:text-tinta">
                Evaluasi
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
