"use client";

import { useRef } from "react";
import { ArrowRight, Box, Camera, Sparkles } from "lucide-react";
import { generateSampleRoomPhotoDataUrl } from "@/lib/room-presets";
import { roomActions } from "@/lib/room-store";

const MAX_UPLOAD_PHOTO_SIDE_PX = 1400;
const PHOTO_JPEG_QUALITY = 0.86;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function resizeDataUrlToJpeg(sourceDataUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(
        1,
        MAX_UPLOAD_PHOTO_SIDE_PX / Math.max(image.width, image.height)
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) {
        resolve(null);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", PHOTO_JPEG_QUALITY));
    };
    image.onerror = () => resolve(null);
    image.src = sourceDataUrl;
  });
}

function PhotoStartCard({
  onPickPhoto,
  onUseSamplePhoto,
}: {
  onPickPhoto: () => void;
  onUseSamplePhoto: () => void;
}) {
  return (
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
            Foto sudut lantai kamar, lalu geser meja/kasur 3D langsung di atas
            fotomu.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onPickPhoto}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#d94e28] px-4 text-[14px] font-semibold text-[#fbfaf7] transition-colors hover:bg-[#b63d1c] active:translate-y-[1px]"
      >
        <Camera className="size-4" />
        <span>Ambil Foto / Pilih dari Galeri</span>
      </button>

      <button
        type="button"
        onClick={onUseSamplePhoto}
        className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-3 text-[13px] font-medium text-[#18191b] hover:border-[#18191b] active:translate-y-[1px]"
      >
        <Sparkles className="size-3.5 text-[#d94e28]" />
        <span>Coba dulu pakai contoh kamar kos</span>
        <ArrowRight className="size-3.5" />
      </button>
    </div>
  );
}

function MaquetteStartButton() {
  return (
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
  );
}

export function WelcomeStartScreen() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const rawDataUrl = await readFileAsDataUrl(file);
    const resizedDataUrl = await resizeDataUrlToJpeg(rawDataUrl);
    if (resizedDataUrl) {
      roomActions.startWithPhoto(resizedDataUrl, file.name, false);
    }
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

      <main className="mx-auto my-auto w-full max-w-[480px] py-6">
        <h1 className="text-balance text-[28px] font-bold leading-[1.14] tracking-[-0.025em] text-[#18191b] sm:text-[34px]">
          Cek Barang Muat di Kamar Sebelum Checkout.
        </h1>
        <p className="mt-2.5 text-pretty text-[14.5px] leading-[1.55] text-[#5c5b57]">
          Jangan tebak-tebak ukuran meja atau kasur di toko online. Pilih cara
          mulai yang paling gampang buat kamu:
        </p>

        <PhotoStartCard
          onPickPhoto={() => fileInputRef.current?.click()}
          onUseSamplePhoto={handleTrySamplePhoto}
        />

        <MaquetteStartButton />
      </main>

      <footer className="mx-auto w-full max-w-[480px] text-center text-[12px] text-[#5c5b57]">
        Foto kamar diproses 100% di HP/browser kamu, tidak diunggah ke server.
      </footer>
    </div>
  );
}
