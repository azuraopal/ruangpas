export type ViewMode = "photo" | "maquette";

export type FurnitureCategory =
  | "desk"
  | "bed"
  | "wardrobe"
  | "chair"
  | "shelf"
  | "appliance";

export type FurnitureFinish = "oak" | "white" | "walnut" | "charcoal";

export interface CatalogPreset {
  id: string;
  name: string;
  category: FurnitureCategory;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  finish: FurnitureFinish;
  badge: string;
}

export interface PlacedItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  xCm: number;
  zCm: number;
  rotationDeg: number;
  finish: FurnitureFinish;
}

export interface PhotoCalibration {
  tileSizeCm: 30 | 40 | 50 | 60;
  cameraTiltDeg: number;
  cameraHeightCm: number;
  cameraDistanceCm: number;
  gridYawDeg: number;
  showTileGrid: boolean;
}

export interface RoomConfig {
  widthCm: number;
  depthCm: number;
  wallHeightCm: number;
  doorOffsetCm: number;
  doorWidthCm: number;
}

export const FINISH_SWATCHES: Record<
  FurnitureFinish,
  { label: string; colorHex: string; legColorHex: string; roughness: number }
> = {
  oak: {
    label: "Kayu Ek",
    colorHex: "#c99e67",
    legColorHex: "#2a2b2d",
    roughness: 0.58,
  },
  white: {
    label: "Putih Matte",
    colorHex: "#f2f0ea",
    legColorHex: "#c99e67",
    roughness: 0.46,
  },
  walnut: {
    label: "Cokelat Walnut",
    colorHex: "#6e4b32",
    legColorHex: "#1d1e20",
    roughness: 0.52,
  },
  charcoal: {
    label: "Hitam Besi",
    colorHex: "#2b2d30",
    legColorHex: "#17181a",
    roughness: 0.42,
  },
};

export const FURNITURE_CATALOG: readonly CatalogPreset[] = [
  {
    id: "meja-kerja-120",
    name: "Meja Kerja 120",
    category: "desk",
    widthCm: 120,
    depthCm: 60,
    heightCm: 75,
    finish: "oak",
    badge: "120×60",
  },
  {
    id: "kasur-single",
    name: "Kasur Kos Single",
    category: "bed",
    widthCm: 90,
    depthCm: 200,
    heightCm: 46,
    finish: "white",
    badge: "90×200",
  },
  {
    id: "lemari-2pintu",
    name: "Lemari 2 Pintu",
    category: "wardrobe",
    widthCm: 80,
    depthCm: 50,
    heightCm: 180,
    finish: "white",
    badge: "80×50",
  },
  {
    id: "kursi-kerja",
    name: "Kursi Kerja",
    category: "chair",
    widthCm: 58,
    depthCm: 58,
    heightCm: 90,
    finish: "charcoal",
    badge: "58×58",
  },
  {
    id: "rak-buku",
    name: "Rak Susun 4 Tingkat",
    category: "shelf",
    widthCm: 64,
    depthCm: 32,
    heightCm: 140,
    finish: "walnut",
    badge: "64×32",
  },
  {
    id: "kasur-queen",
    name: "Kasur Queen",
    category: "bed",
    widthCm: 160,
    depthCm: 200,
    heightCm: 50,
    finish: "oak",
    badge: "160×200",
  },
  {
    id: "kulkas-mini",
    name: "Kulkas Mini / Nakas",
    category: "appliance",
    widthCm: 48,
    depthCm: 50,
    heightCm: 84,
    finish: "charcoal",
    badge: "48×50",
  },
] as const;
