"use client";

import {
  DirectionalRouteTransition,
  useRuangPasRouter,
} from "@/components/transitions/RouteTransition";
import { AppHeader } from "@/components/ui/AppHeader";

export default function PanduanPage() {
  const { go } = useRuangPasRouter();

  return (
    <DirectionalRouteTransition>
      <div className="flex min-h-dvh flex-col bg-[#f4f2ed]">
        <AppHeader />

        <main className="mx-auto w-full max-w-[880px] flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <h1 className="text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#18191b] sm:text-[36px]">
            Cara Mencocokkan Barang ke Foto Kamar dalam 15 Detik
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-pretty text-[15px] leading-[1.6] text-[#5c5b57]">
            Tanpa meteran laser atau aplikasi berat—cukup gunakan ukuran ubin
            keramik lantai kamar Anda sebagai patokan skala 1:1.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            <section className="rounded-[10px] border border-[#d8d3c8] bg-[#fbfaf7] p-5">
              <h2 className="text-[17px] font-semibold text-[#18191b]">
                <span className="mr-1.5 font-mono text-[#d94e28]">01.</span>
                Foto Sudut Lantai Kamar
              </h2>
              <p className="mt-2 text-pretty text-[13.5px] leading-[1.58] text-[#5c5b57]">
                Berdiri sekitar 2–3 meter dari sudut kamar yang ingin ditaruh
                barang, pastikan lantai keramik dan pertemuan dinding terlihat
                jelas di foto.
              </p>
            </section>

            <section className="rounded-[10px] border border-[#d8d3c8] bg-[#fbfaf7] p-5">
              <h2 className="text-[17px] font-semibold text-[#18191b]">
                <span className="mr-1.5 font-mono text-[#d94e28]">02.</span>
                Samakan Grid Keramik
              </h2>
              <p className="mt-2 text-pretty text-[13.5px] leading-[1.58] text-[#5c5b57]">
                Buka tab <strong>Foto & Grid</strong>, pilih ukuran ubin lantai
                Anda (umumnya <span className="font-mono">40×40 cm</span> untuk
                kos/rumah atau <span className="font-mono">60×60 cm</span>), lalu
                geser kemiringan sampai garis merah sejajar dengan nat keramik.
              </p>
            </section>

            <section className="rounded-[10px] border border-[#d8d3c8] bg-[#fbfaf7] p-5">
              <h2 className="text-[17px] font-semibold text-[#18191b]">
                <span className="mr-1.5 font-mono text-[#d94e28]">03.</span>
                Taruh Barang & Cek Pintu
              </h2>
              <p className="mt-2 text-pretty text-[13.5px] leading-[1.58] text-[#5c5b57]">
                Masukkan ukuran <span className="font-mono">P × L × T cm</span>{" "}
                dari deskripsi toko online, geser posisinya dengan satu jari, lalu
                ketuk <strong>Denah 3D</strong> untuk memastikan pintu kamar tidak
                mentok saat dibuka.
              </p>
            </section>
          </div>

          <div className="mt-8 flex items-center justify-between rounded-[10px] border border-[#d8d3c8] bg-[#eae6de] p-4 sm:p-5">
            <div className="text-[13.5px] text-[#18191b]">
              <strong>Tips:</strong> Setelah posisi pas, ketuk tombol{" "}
              <strong>Simpan Gambar</strong> di kanan atas untuk mengunduh foto
              simulasi lengkap dengan catatan ukuran sentimeternya.
            </div>
            <button
              type="button"
              onClick={() => go("/", "nav-back")}
              className="ml-4 shrink-0 rounded-[6px] bg-[#d94e28] px-4 py-2.5 text-[13px] font-semibold text-[#fbfaf7] active:translate-y-[1px]"
            >
              Mulai Coba Sekarang
            </button>
          </div>
        </main>
      </div>
    </DirectionalRouteTransition>
  );
}
