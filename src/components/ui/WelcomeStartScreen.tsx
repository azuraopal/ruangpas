"use client";

import { useRef } from "react";
import { ArrowRight, Box, Camera, Sparkles } from "lucide-react";
import { generateSampleRoomPhotoDataUrl } from "@/lib/room-presets";
import { roomActions } from "@/lib/room-store";

export function WelcomeStartScreen() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
          roomActions.startWithPhoto(
            c.toDataURL("image/jpeg", 0.86),
            file.name,
            false
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleTrySamplePhoto = () => {
    const sampleUrl = generateSampleRoomPhotoDataUrl("kos-cerah");
    roomActions.startWithPhoto(
      sampleUrl,
      "Contoh Kamar Kos (40×40 cm)",
      true
    );
  };

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-[#f4f2ed] px-4 py-6 sm:px-6 sm:py-10">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelected}
        className="hidden"
      />

      {/* Top Brand */}
      <div className="mx-auto flex w-full max-w-[480px] items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-[6px] bg-[#18191b] font-mono text-[12px] font-bold text-[#fbfaf7]">
            RP
          </span>
          <span className="text-[16px] font-bold tracking-[-0.02em] text-[#18191b]">
            RuangPas
          </span>
        </div>
        <span className="rounded-full border border-[#d8d3c8] bg-[#fbfaf7] px-2.5 py-0.5 font-mono text-[11px] text-[#5c5b57]">
          Skala 1:1 cm
        </span>
      </div>

      {/* Center Focused Value Prop & 2 Clear Choices */}
      <main className="mx-auto my-auto w-full max-w-[480px] py-6">
        <h1 className="text-balance text-[28px] font-bold leading-[1.14] tracking-[-0.025em] text-[#18191b] sm:text-[34px]">
          Cek Barang Muat di Kamar Sebelum Checkout.
        </h1>
        <p className="mt-2.5 text-pretty text-[14.5px] leading-[1.55] text-[#5c5b57]">
          Jangan tebak-tebak ukuran meja atau kasur di toko online. Pilih cara
          mulai yang paling gampang buat kamu:
        </p>

        {/* Option 1: Photo Match (Primary) */}
        <div className="mt-6 rounded-[14px] border border-[#d8d3c8] bg-[#fbfaf7] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#d94e28]/12 text-[#d94e28]">
              <Camera className="size-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-[#18191b]">
                Cocokkan ke Foto Kamar Kamu
              </h2>
              <p className="mt-1 text-[13px] leading-[1.5] text-[#5c5b57]">
                Foto sudut lantai kamar, lalu geser meja/kasur 3D langsung di
                atas fotomu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#d94e28] px-4 text-[14px] font-semibold text-[#fbfaf7] transition-colors hover:bg-[#b63d1c] active:translate-y-[1px]"
          >
            <Camera className="size-4" />
            <span>Ambil Foto / Pilih dari Galeri</span>
          </button>

          <button
            type="button"
            onClick={handleTrySamplePhoto}
            className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-3 text-[13px] font-medium text-[#18191b] hover:border-[#18191b] active:translate-y-[1px]"
          >
            <Sparkles className="size-3.5 text-[#d94e28]" />
            <span>Coba dulu pakai contoh kamar kos</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>

        {/* Option 2: Room Dimensions Maquette (No Photo Needed) */}
        <button
          type="button"
          onClick={() => roomActions.startWithMaquette(300, 280)}
          className="mt-3 flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#d8d3c8] bg-[#eae6de] p-4 text-left transition-colors hover:border-[#18191b] active:translate-y-[1px]"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#18191b] text-[#fbfaf7]">
              <Box className="size-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-semibold text-[#18191b]">
                Cek Pakai Ukuran Kamar (Denah 3D)
              </div>
              <div className="mt-0.5 text-[12.5px] text-[#5c5b57]">
                Tanpa foto · Cek sisa ruang & apakah pintu mentok
              </div>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-[#18191b]" />
        </button>
      </main>

      {/* Bottom Reassurance */}
      <footer className="mx-auto w-full max-w-[480px] text-center text-[12px] text-[#5c5b57]">
        Foto kamar diproses 100% di HP/browser kamu, tidak diunggah ke server.
      </footer>
    </div>
  );
}
