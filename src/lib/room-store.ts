import { useSyncExternalStore } from "react";
import { evaluateRoomClearance } from "./clearance-math";
import {
  FURNITURE_CATALOG,
  type CatalogPreset,
  type FurnitureCategory,
  type FurnitureFinish,
  type PhotoCalibration,
  type PlacedItem,
  type RoomConfig,
  type ViewMode,
} from "./room-types";

export type FlowStep = "welcome" | "calibrate-photo" | "workspace";

export interface RoomStateSnapshot {
  step: FlowStep;
  mode: ViewMode;
  room: RoomConfig;
  calibration: PhotoCalibration;
  photoUrl: string | null;
  photoLabel: string;
  items: PlacedItem[];
  selectedItemId: string | null;
}

const STORAGE_KEY = "ruangpas-ux-v2";
const MAX_STORED_PHOTO_LENGTH = 1_800_000;

const DEFAULT_SNAPSHOT: RoomStateSnapshot = {
  step: "welcome",
  mode: "photo",
  room: {
    widthCm: 300,
    depthCm: 280,
    wallHeightCm: 260,
    doorOffsetCm: 50,
    doorWidthCm: 80,
  },
  calibration: {
    tileSizeCm: 40,
    cameraTiltDeg: 26,
    cameraHeightCm: 145,
    cameraDistanceCm: 300,
    gridYawDeg: -16,
    showTileGrid: false,
  },
  photoUrl: null,
  photoLabel: "Contoh Kamar Kos (Keramik 40×40 cm)",
  items: [
    {
      id: "item-initial-desk",
      name: "Meja Kerja",
      category: "desk",
      widthCm: 120,
      depthCm: 60,
      heightCm: 75,
      xCm: 10,
      zCm: -30,
      rotationDeg: 0,
      finish: "oak",
    },
  ],
  selectedItemId: "item-initial-desk",
};

let state: RoomStateSnapshot = DEFAULT_SNAPSHOT;
let hydrated = false;
const listeners = new Set<() => void>();

function persistStateSnapshot(snapshot: RoomStateSnapshot) {
  if (typeof window === "undefined" || !hydrated) return;

  try {
    const serializable: RoomStateSnapshot = {
      ...snapshot,
      photoUrl:
        snapshot.photoUrl && snapshot.photoUrl.length > MAX_STORED_PHOTO_LENGTH
          ? null
          : snapshot.photoUrl,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    return;
  }
}

function emit() {
  persistStateSnapshot(state);
  for (const listener of listeners) {
    listener();
  }
}

function createUniqueItemId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function findBestOpenSpot(
  baseItem: PlacedItem,
  existing: PlacedItem[],
  room: RoomConfig
): PlacedItem {
  const stepCm = 35;
  const maxHalfX = Math.max(
    0,
    Math.floor((room.widthCm - baseItem.widthCm) / 2) - 8
  );
  const maxHalfZ = Math.max(
    0,
    Math.floor((room.depthCm - baseItem.depthCm) / 2) - 8
  );

  const candidates: Array<{ x: number; z: number }> = [{ x: 0, z: 0 }];
  for (let ring = 1; ring <= 5; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dz = -ring; dz <= ring; dz++) {
        if (Math.abs(dx) !== ring && Math.abs(dz) !== ring) continue;
        const candidateX = Math.max(-maxHalfX, Math.min(maxHalfX, dx * stepCm));
        const candidateZ = Math.max(-maxHalfZ, Math.min(maxHalfZ, dz * stepCm));
        candidates.push({ x: candidateX, z: candidateZ });
      }
    }
  }

  for (const point of candidates) {
    const candidateItem: PlacedItem = {
      ...baseItem,
      xCm: point.x,
      zCm: point.z,
    };
    const report = evaluateRoomClearance([...existing, candidateItem], room);
    if (!report.byItemId[candidateItem.id]?.hasWarning) {
      return candidateItem;
    }
  }

  return { ...baseItem, xCm: 0, zCm: 0 };
}

export const roomActions = {
  hydrateFromStorage(fallbackPhotoUrl: string) {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;

    try {
      const savedJson = window.localStorage.getItem(STORAGE_KEY);
      if (savedJson) {
        const parsed = JSON.parse(savedJson) as Partial<RoomStateSnapshot>;
        state = {
          ...DEFAULT_SNAPSHOT,
          ...parsed,
          room: { ...DEFAULT_SNAPSHOT.room, ...(parsed.room ?? {}) },
          calibration: {
            ...DEFAULT_SNAPSHOT.calibration,
            ...(parsed.calibration ?? {}),
          },
          photoUrl: parsed.photoUrl || fallbackPhotoUrl,
          items: Array.isArray(parsed.items)
            ? parsed.items
            : DEFAULT_SNAPSHOT.items,
        };
      } else {
        state = { ...state, photoUrl: fallbackPhotoUrl };
      }
    } catch {
      state = { ...state, photoUrl: fallbackPhotoUrl };
    }

    emit();
  },

  openWelcome() {
    state = { ...state, step: "welcome" };
    emit();
  },

  startWithPhoto(
    photoUrl: string,
    photoLabel: string,
    skipCalibration = false
  ) {
    state = {
      ...state,
      mode: "photo",
      photoUrl,
      photoLabel,
      step: skipCalibration ? "workspace" : "calibrate-photo",
      calibration: {
        ...state.calibration,
        showTileGrid: !skipCalibration,
      },
    };
    emit();
  },

  openPhotoCalibration() {
    state = {
      ...state,
      mode: "photo",
      step: "calibrate-photo",
      calibration: {
        ...state.calibration,
        showTileGrid: true,
      },
    };
    emit();
  },

  finishCalibration() {
    state = {
      ...state,
      step: "workspace",
      calibration: {
        ...state.calibration,
        showTileGrid: false,
      },
    };
    emit();
  },

  startWithMaquette(widthCm?: number, depthCm?: number) {
    state = {
      ...state,
      mode: "maquette",
      step: "workspace",
      room: {
        ...state.room,
        widthCm: widthCm ?? state.room.widthCm,
        depthCm: depthCm ?? state.room.depthCm,
      },
    };
    emit();
  },

  setMode(mode: ViewMode) {
    if (state.mode === mode && state.step === "workspace") return;
    state = {
      ...state,
      mode,
      step: "workspace",
      calibration: {
        ...state.calibration,
        showTileGrid: false,
      },
    };
    emit();
  },

  updateCalibration(patch: Partial<PhotoCalibration>) {
    state = {
      ...state,
      calibration: {
        ...state.calibration,
        ...patch,
      },
    };
    emit();
  },

  updateRoom(patch: Partial<RoomConfig>) {
    state = {
      ...state,
      room: {
        ...state.room,
        ...patch,
      },
    };
    emit();
  },

  selectItem(id: string | null) {
    if (state.selectedItemId === id) return;
    state = { ...state, selectedItemId: id };
    emit();
  },

  addPresetItem(preset: CatalogPreset) {
    const id = createUniqueItemId();
    const draft: PlacedItem = {
      id,
      name: preset.name,
      category: preset.category,
      widthCm: preset.widthCm,
      depthCm: preset.depthCm,
      heightCm: preset.heightCm,
      xCm: 0,
      zCm: 0,
      rotationDeg: 0,
      finish: preset.finish,
    };
    const placed = findBestOpenSpot(draft, state.items, state.room);
    state = {
      ...state,
      items: [...state.items, placed],
      selectedItemId: id,
    };
    emit();
  },

  addCustomItem(input: {
    name: string;
    category: FurnitureCategory;
    widthCm: number;
    depthCm: number;
    heightCm: number;
    finish: FurnitureFinish;
  }) {
    const id = createUniqueItemId();
    const draft: PlacedItem = {
      id,
      name: input.name.trim() || "Barang Custom",
      category: input.category,
      widthCm: Math.max(20, Math.min(400, Math.round(input.widthCm))),
      depthCm: Math.max(20, Math.min(400, Math.round(input.depthCm))),
      heightCm: Math.max(15, Math.min(260, Math.round(input.heightCm))),
      xCm: 0,
      zCm: 0,
      rotationDeg: 0,
      finish: input.finish,
    };
    const placed = findBestOpenSpot(draft, state.items, state.room);
    state = {
      ...state,
      items: [...state.items, placed],
      selectedItemId: id,
    };
    emit();
  },

  moveItem(id: string, xCm: number, zCm: number) {
    const clampedX = Math.max(-260, Math.min(260, Math.round(xCm)));
    const clampedZ = Math.max(-260, Math.min(260, Math.round(zCm)));
    state = {
      ...state,
      items: state.items.map((item) =>
        item.id === id ? { ...item, xCm: clampedX, zCm: clampedZ } : item
      ),
    };
    emit();
  },

  updateItem(id: string, patch: Partial<Omit<PlacedItem, "id">>) {
    state = {
      ...state,
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    };
    emit();
  },

  rotateSelected(deltaDeg = 45) {
    if (!state.selectedItemId) return;
    state = {
      ...state,
      items: state.items.map((item) =>
        item.id === state.selectedItemId
          ? { ...item, rotationDeg: (item.rotationDeg + deltaDeg + 360) % 360 }
          : item
      ),
    };
    emit();
  },

  duplicateSelected() {
    const target = state.items.find((item) => item.id === state.selectedItemId);
    if (!target) return;
    const id = createUniqueItemId();
    const placed = findBestOpenSpot({ ...target, id }, state.items, state.room);
    state = {
      ...state,
      items: [...state.items, placed],
      selectedItemId: id,
    };
    emit();
  },

  removeSelected() {
    if (!state.selectedItemId) return;
    const remaining = state.items.filter(
      (item) => item.id !== state.selectedItemId
    );
    state = {
      ...state,
      items: remaining,
      selectedItemId: remaining[remaining.length - 1]?.id ?? null,
    };
    emit();
  },

  clearAllItems() {
    state = {
      ...state,
      items: [],
      selectedItemId: null,
    };
    emit();
  },
};

export { FURNITURE_CATALOG };

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return DEFAULT_SNAPSHOT;
}

export function useRoomStore(): RoomStateSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
