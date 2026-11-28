"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { evaluateRoomClearance } from "@/lib/clearance-math";
import {
  FINISH_SWATCHES,
  FURNITURE_CATALOG,
  type FurnitureCategory,
  type FurnitureFinish,
  type PlacedItem,
  type RoomConfig,
} from "@/lib/room-types";
import { roomActions, useRoomStore } from "@/lib/room-store";
import { cn } from "@/lib/utils";

const TILE_SIZES_CM = [30, 40, 50, 60] as const;

const CATEGORY_OPTIONS: Array<{ value: FurnitureCategory; label: string }> = [
  { value: "desk", label: "Meja" },
  { value: "bed", label: "Kasur" },
  { value: "wardrobe", label: "Lemari" },
  { value: "chair", label: "Kursi" },
  { value: "shelf", label: "Rak" },
  { value: "appliance", label: "Kulkas / Nakas" },
];

const ROOM_QUICK_SIZES = [
  { label: "Kos 2.5×2.5 m", widthCm: 250, depthCm: 250 },
  { label: "Kos 3×2.8 m", widthCm: 300, depthCm: 280 },
  { label: "Kamar 3×4 m", widthCm: 300, depthCm: 400 },
  { label: "Studio 4×4 m", widthCm: 400, depthCm: 400 },
] as const;

type ActiveSheet = "none" | "edit-selected" | "add-custom" | "room-size";

function clampDimension(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function CalibrationBottomBar() {
  const { calibration } = useRoomStore();

  return (
    <section className="shrink-0 border-t border-[#d8d3c8] bg-[#fbfaf7] px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] lg:w-[390px] lg:border-t-0 lg:border-l lg:p-5">
      <div className="mx-auto max-w-[540px] space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-semibold text-[#18191b]">
            Ukuran 1 kotak keramik di fotomu:
          </span>
          <span className="font-mono text-[11px] text-[#5c5b57]">
            Umumnya 40×40
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {TILE_SIZES_CM.map((tileSize) => (
            <button
              key={tileSize}
              type="button"
              onClick={() =>
                roomActions.updateCalibration({ tileSizeCm: tileSize })
              }
              className={cn(
                "h-10 rounded-[8px] border font-mono text-[12.5px] font-semibold tabular-nums transition-colors",
                calibration.tileSizeCm === tileSize
                  ? "border-[#18191b] bg-[#18191b] text-[#fbfaf7]"
                  : "border-[#d8d3c8] bg-[#f4f2ed] text-[#18191b]"
              )}
            >
              {tileSize}×{tileSize}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 pt-0.5">
          <span className="shrink-0 text-[12px] text-[#5c5b57]">
            Besar kotak:
          </span>
          <input
            type="range"
            min={170}
            max={450}
            step={5}
            aria-label="Sesuaikan besar kotak keramik dengan jarak foto"
            value={620 - calibration.cameraDistanceCm}
            onChange={(event) =>
              roomActions.updateCalibration({
                cameraDistanceCm: 620 - Number(event.target.value),
              })
            }
            className="h-2 flex-1 accent-[#d94e28]"
          />
        </div>

        <button
          type="button"
          onClick={() => roomActions.finishCalibration()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#d94e28] text-[14px] font-semibold text-[#fbfaf7] active:translate-y-[1px]"
        >
          <span>Sudah Pas, Lanjut Taruh Barang</span>
          <ArrowRight className="size-4" />
        </button>
      </div>
    </section>
  );
}

export function WorkspaceBottomBar() {
  const { mode, room, items, selectedItemId } = useRoomStore();
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>("none");

  const selectedItem =
    items.find((item) => item.id === selectedItemId) ?? null;
  const report = useMemo(
    () => evaluateRoomClearance(items, room),
    [items, room]
  );

  const firstWarningItem = items.find(
    (item) => report.byItemId[item.id]?.hasWarning
  );
  const firstWarningText = firstWarningItem
    ? `${firstWarningItem.name}: ${report.byItemId[firstWarningItem.id]?.message}`
    : null;

  return (
    <>
      <aside className="flex shrink-0 flex-col border-t border-[#d8d3c8] bg-[#fbfaf7] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:h-[calc(100dvh-49px)] lg:w-[390px] lg:justify-between lg:overflow-y-auto lg:border-t-0 lg:border-l lg:p-5">
        <div className="space-y-2.5 lg:space-y-5">
          {mode === "maquette" && (
            <MaquetteClearanceBanner
              warningText={firstWarningText}
              itemCount={items.length}
              freeAreaM2={report.freeAreaM2}
              onOpenRoomSize={() => setActiveSheet("room-size")}
            />
          )}

          {selectedItem ? (
            <SelectedItemToolbar
              item={selectedItem}
              onEditSize={() => setActiveSheet("edit-selected")}
            />
          ) : (
            <div className="px-1 text-[12.5px] text-[#5c5b57]">
              Ketuk barang di kamar untuk menggeser/memutar, atau tambah barang:
            </div>
          )}

          <FurnitureCatalogStrip
            onOpenCustomSheet={() => setActiveSheet("add-custom")}
          />
        </div>

        <div className="hidden border-t border-[#d8d3c8] pt-4 text-[12px] text-[#5c5b57] lg:block">
          Total {items.length} barang di ruangan · Semua perubahan tersimpan
          otomatis di browser ini.
        </div>
      </aside>

      {activeSheet === "edit-selected" && selectedItem && (
        <EditSelectedItemSheet
          item={selectedItem}
          onClose={() => setActiveSheet("none")}
        />
      )}

      {activeSheet === "add-custom" && (
        <AddCustomItemSheet onClose={() => setActiveSheet("none")} />
      )}

      {activeSheet === "room-size" && (
        <RoomSizeSheet room={room} onClose={() => setActiveSheet("none")} />
      )}
    </>
  );
}

function MaquetteClearanceBanner({
  warningText,
  itemCount,
  freeAreaM2,
  onOpenRoomSize,
}: {
  warningText: string | null;
  itemCount: number;
  freeAreaM2: number;
  onOpenRoomSize: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-[12px]",
        warningText
          ? "border-[#c2410c]/40 bg-[#fff7ed] text-[#9a3412]"
          : "border-[#1d6b48]/35 bg-[#f0fdf4] text-[#166534]"
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5 font-medium">
        {warningText ? (
          <AlertTriangle className="size-4 shrink-0" />
        ) : (
          <CheckCircle2 className="size-4 shrink-0" />
        )}
        <span className="truncate">
          {warningText ??
            `Semua ${itemCount} barang muat · Sisa lega ${freeAreaM2.toFixed(1)} m²`}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenRoomSize}
        className="flex shrink-0 items-center gap-1 rounded-[5px] border border-current/25 bg-white/80 px-2 py-1 text-[11px] font-semibold"
      >
        <SlidersHorizontal className="size-3" />
        <span>Ukuran Kamar</span>
      </button>
    </div>
  );
}

function SelectedItemToolbar({
  item,
  onEditSize,
}: {
  item: PlacedItem;
  onEditSize: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[9px] border border-[#d8d3c8] bg-[#f4f2ed] px-2.5 py-2">
      <div className="min-w-0">
        <div className="truncate text-[13px] font-semibold text-[#18191b]">
          {item.name}
        </div>
        <div className="font-mono text-[11px] tabular-nums text-[#5c5b57]">
          {item.widthCm}×{item.depthCm}×{item.heightCm} cm · Geser di layar
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => roomActions.rotateSelected(45)}
          className="flex h-9 items-center gap-1 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7] px-2.5 text-[12px] font-semibold text-[#18191b] active:translate-y-[1px]"
        >
          <RotateCw className="size-3.5" />
          <span>Putar</span>
        </button>

        <button
          type="button"
          onClick={onEditSize}
          className="flex h-9 items-center gap-1 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7] px-2.5 text-[12px] font-semibold text-[#18191b] active:translate-y-[1px]"
        >
          <Pencil className="size-3.5" />
          <span>Ukuran</span>
        </button>

        <button
          type="button"
          onClick={() => roomActions.removeSelected()}
          aria-label="Hapus barang ini"
          className="flex h-9 items-center justify-center rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7] px-2 text-[#c2410c] active:translate-y-[1px]"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

function FurnitureCatalogStrip({
  onOpenCustomSheet,
}: {
  onOpenCustomSheet: () => void;
}) {
  return (
    <div>
      <div className="hidden pb-2 text-[12.5px] font-semibold text-[#18191b] lg:block">
        Tambah Barang ke Ruangan
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-2 lg:overflow-visible">
        <button
          type="button"
          onClick={onOpenCustomSheet}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#18191b] px-3 text-[12px] font-semibold whitespace-nowrap text-[#fbfaf7] active:translate-y-[1px] lg:col-span-2 lg:justify-center"
        >
          <Plus className="size-3.5 text-[#f59e0b]" />
          <span>Input Ukuran Toko Online (cm)</span>
        </button>

        {FURNITURE_CATALOG.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => roomActions.addPresetItem(preset)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-3 text-[12px] font-medium whitespace-nowrap text-[#18191b] hover:border-[#18191b] active:translate-y-[1px] lg:justify-between"
          >
            <span className="truncate">+ {preset.name}</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#5c5b57]">
              {preset.badge}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function DimensionNumberField({
  label,
  min,
  max,
  step,
  value,
  onChangeValue,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number | string;
  onChangeValue: (rawValue: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-[11.5px] font-medium text-[#5c5b57]">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChangeValue(event.target.value)}
        className="mt-1 h-11 w-full rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-3 font-mono text-[15px] font-semibold tabular-nums"
      />
    </label>
  );
}

function FinishPickerGrid({
  selectedFinish,
  onSelectFinish,
  compact = false,
}: {
  selectedFinish: FurnitureFinish;
  onSelectFinish: (finish: FurnitureFinish) => void;
  compact?: boolean;
}) {
  const finishes = Object.keys(FINISH_SWATCHES) as FurnitureFinish[];

  return (
    <div className="grid grid-cols-4 gap-2">
      {finishes.map((finishKey) => (
        <button
          key={finishKey}
          type="button"
          onClick={() => onSelectFinish(finishKey)}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-[8px] border text-[12px] font-semibold",
            compact ? "h-9" : "h-10",
            selectedFinish === finishKey
              ? "border-[#18191b] bg-[#18191b] text-[#fbfaf7]"
              : "border-[#d8d3c8] bg-[#f4f2ed] text-[#18191b]"
          )}
        >
          <span
            className="size-3 rounded-full border border-black/20"
            style={{ backgroundColor: FINISH_SWATCHES[finishKey].colorHex }}
          />
          <span>{FINISH_SWATCHES[finishKey].label.split(" ")[0]}</span>
        </button>
      ))}
    </div>
  );
}

function EditSelectedItemSheet({
  item,
  onClose,
}: {
  item: PlacedItem;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal title={`Ubah ${item.name}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <DimensionNumberField
            label="Panjang (cm)"
            min={20}
            max={400}
            value={item.widthCm}
            onChangeValue={(raw) =>
              roomActions.updateItem(item.id, {
                widthCm: clampDimension(Number(raw) || 20, 20, 400),
              })
            }
          />
          <DimensionNumberField
            label="Lebar (cm)"
            min={20}
            max={400}
            value={item.depthCm}
            onChangeValue={(raw) =>
              roomActions.updateItem(item.id, {
                depthCm: clampDimension(Number(raw) || 20, 20, 400),
              })
            }
          />
          <DimensionNumberField
            label="Tinggi (cm)"
            min={15}
            max={260}
            value={item.heightCm}
            onChangeValue={(raw) =>
              roomActions.updateItem(item.id, {
                heightCm: clampDimension(Number(raw) || 15, 15, 260),
              })
            }
          />
        </div>

        <div>
          <div className="mb-1.5 text-[12px] font-medium text-[#5c5b57]">
            Warna Material
          </div>
          <FinishPickerGrid
            selectedFinish={item.finish}
            onSelectFinish={(finish) =>
              roomActions.updateItem(item.id, { finish })
            }
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full rounded-[10px] bg-[#18191b] text-[14px] font-semibold text-[#fbfaf7]"
        >
          Selesai
        </button>
      </div>
    </BottomSheetModal>
  );
}

function AddCustomItemSheet({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("Meja Toko Online");
  const [category, setCategory] = useState<FurnitureCategory>("desk");
  const [widthInput, setWidthInput] = useState("120");
  const [depthInput, setDepthInput] = useState("60");
  const [heightInput, setHeightInput] = useState("75");
  const [finish, setFinish] = useState<FurnitureFinish>("oak");

  const handleCreateCustomItem = () => {
    roomActions.addCustomItem({
      name,
      category,
      widthCm: Number(widthInput) || 100,
      depthCm: Number(depthInput) || 50,
      heightCm: Number(heightInput) || 75,
      finish,
    });
    onClose();
  };

  return (
    <BottomSheetModal
      title="Masukkan Ukuran Barang Toko Online"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11.5px] font-medium text-[#5c5b57]">
              Nama Barang
            </span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 h-10 w-full rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-3 text-[13px]"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-[#5c5b57]">
              Jenis Bentuk 3D
            </span>
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as FurnitureCategory)
              }
              className="mt-1 h-10 w-full rounded-[8px] border border-[#d8d3c8] bg-[#f4f2ed] px-2.5 text-[13px]"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <DimensionNumberField
            label="Panjang (cm)"
            min={20}
            max={400}
            value={widthInput}
            onChangeValue={setWidthInput}
          />
          <DimensionNumberField
            label="Lebar (cm)"
            min={20}
            max={400}
            value={depthInput}
            onChangeValue={setDepthInput}
          />
          <DimensionNumberField
            label="Tinggi (cm)"
            min={15}
            max={260}
            value={heightInput}
            onChangeValue={setHeightInput}
          />
        </div>

        <FinishPickerGrid
          selectedFinish={finish}
          onSelectFinish={setFinish}
          compact
        />

        <button
          type="button"
          onClick={handleCreateCustomItem}
          className="h-11 w-full rounded-[10px] bg-[#d94e28] text-[14px] font-semibold text-[#fbfaf7]"
        >
          Pasang Barang ke Kamar
        </button>
      </div>
    </BottomSheetModal>
  );
}

function RoomSizeSheet({
  room,
  onClose,
}: {
  room: RoomConfig;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal
      title="Atur Ukuran Kamar & Posisi Pintu"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {ROOM_QUICK_SIZES.map((preset) => {
            const isActive =
              room.widthCm === preset.widthCm &&
              room.depthCm === preset.depthCm;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  roomActions.updateRoom({
                    widthCm: preset.widthCm,
                    depthCm: preset.depthCm,
                  })
                }
                className={cn(
                  "h-10 rounded-[8px] border text-[12.5px] font-semibold",
                  isActive
                    ? "border-[#18191b] bg-[#18191b] text-[#fbfaf7]"
                    : "border-[#d8d3c8] bg-[#f4f2ed] text-[#18191b]"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <DimensionNumberField
            label="Panjang Kamar (cm)"
            min={150}
            max={600}
            step={10}
            value={room.widthCm}
            onChangeValue={(raw) =>
              roomActions.updateRoom({
                widthCm: clampDimension(Number(raw) || 250, 150, 600),
              })
            }
          />
          <DimensionNumberField
            label="Lebar Kamar (cm)"
            min={150}
            max={600}
            step={10}
            value={room.depthCm}
            onChangeValue={(raw) =>
              roomActions.updateRoom({
                depthCm: clampDimension(Number(raw) || 250, 150, 600),
              })
            }
          />
        </div>

        <div>
          <div className="flex justify-between text-[12px]">
            <span className="font-medium text-[#5c5b57]">
              Geser Posisi Pintu Kamar
            </span>
            <span className="font-mono tabular-nums text-[#18191b]">
              Lebar pintu {room.doorWidthCm} cm
            </span>
          </div>
          <input
            type="range"
            min={-Math.round(room.widthCm / 2) + 15}
            max={Math.round(room.widthCm / 2) - room.doorWidthCm - 15}
            value={room.doorOffsetCm}
            onChange={(event) =>
              roomActions.updateRoom({
                doorOffsetCm: Number(event.target.value),
              })
            }
            className="mt-1.5 h-2 w-full accent-[#d94e28]"
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full rounded-[10px] bg-[#18191b] text-[14px] font-semibold text-[#fbfaf7]"
        >
          Selesai
        </button>
      </div>
    </BottomSheetModal>
  );
}

function BottomSheetModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[460px] rounded-t-[16px] border-t border-[#d8d3c8] bg-[#fbfaf7] p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[14px] sm:border sm:p-5"
      >
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="text-[16px] font-bold text-[#18191b]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex size-8 items-center justify-center rounded-full bg-[#eae6de] text-[#18191b]"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
