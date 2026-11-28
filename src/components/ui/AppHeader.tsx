"use client";

import { Box, Camera, ChevronLeft, Download } from "lucide-react";
import { roomActions, useRoomStore } from "@/lib/room-store";
import { cn } from "@/lib/utils";

export function AppHeader({ onExportPng }: { onExportPng?: () => void }) {
  const { step, mode } = useRoomStore();

  if (step === "calibrate-photo") {
    return (
      <header
        style={{ viewTransitionName: "ruangpas-header" }}
        className="z-30 flex h-12 shrink-0 items-center justify-between border-b border-[#d8d3c8] bg-[#f4f2ed] px-3 sm:px-5"
      >
        <button
          type="button"
          onClick={() => roomActions.openWelcome()}
          className="flex h-8 items-center gap-1 rounded-[6px] px-2 text-[13px] font-medium text-[#18191b] active:translate-y-[1px]"
        >
          <ChevronLeft className="size-4" />
          <span>Ganti Foto</span>
        </button>

        <span className="text-[13px] font-semibold text-[#18191b]">
          Langkah 1/2 · Pasin Lantai
        </span>

        <button
          type="button"
          onClick={() => roomActions.finishCalibration()}
          className="text-[12.5px] font-semibold text-[#5c5b57] underline underline-offset-2"
        >
          Lewati
        </button>
      </header>
    );
  }

  return (
    <header
      style={{ viewTransitionName: "ruangpas-header" }}
      className="z-30 flex h-12 shrink-0 items-center justify-between gap-1.5 border-b border-[#d8d3c8] bg-[#f4f2ed] px-2.5 sm:h-13 sm:px-5"
    >
      {/* Left: Back to Start / Change Photo */}
      <button
        type="button"
        onClick={() => roomActions.openWelcome()}
        className="flex h-8 shrink-0 items-center gap-1 rounded-[6px] border border-[#d8d3c8] bg-[#fbfaf7] px-2 text-[12px] font-semibold text-[#18191b] active:translate-y-[1px] sm:px-2.5"
      >
        <ChevronLeft className="size-3.5" />
        <span>Awal</span>
      </button>

      {/* Center: Unmistakable 2-Mode Switch */}
      <div
        role="tablist"
        aria-label="Pilih tampilan kamar"
        className="flex shrink-0 items-center rounded-[8px] border border-[#d8d3c8] bg-[#eae6de] p-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "photo"}
          onClick={() => roomActions.setMode("photo")}
          className={cn(
            "flex h-7 items-center gap-1 rounded-[6px] px-2.5 text-[12px] font-semibold whitespace-nowrap transition-colors sm:px-3",
            mode === "photo"
              ? "bg-[#18191b] text-[#fbfaf7]"
              : "text-[#5c5b57] hover:text-[#18191b]"
          )}
        >
          <Camera className="size-3.5 shrink-0" />
          <span>Foto</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "maquette"}
          onClick={() => roomActions.setMode("maquette")}
          className={cn(
            "flex h-7 items-center gap-1 rounded-[6px] px-2.5 text-[12px] font-semibold whitespace-nowrap transition-colors sm:px-3",
            mode === "maquette"
              ? "bg-[#18191b] text-[#fbfaf7]"
              : "text-[#5c5b57] hover:text-[#18191b]"
          )}
        >
          <Box className="size-3.5 shrink-0" />
          <span>Cek Pintu & Denah</span>
        </button>
      </div>

      {/* Right: Save Image with Visible Label on Mobile too! */}
      <button
        type="button"
        onClick={onExportPng}
        className="flex h-8 shrink-0 items-center gap-1 rounded-[6px] bg-[#d94e28] px-2.5 text-[12px] font-semibold text-[#fbfaf7] transition-colors hover:bg-[#b63d1c] active:translate-y-[1px] sm:px-3"
      >
        <Download className="size-3.5 shrink-0" />
        <span>Simpan</span>
      </button>
    </header>
  );
}
