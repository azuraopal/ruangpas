import type { PlacedItem, RoomConfig } from "./room-types";

export interface Point2D {
  x: number;
  z: number;
}

export interface ItemIssue {
  itemId: string;
  outOfBounds: boolean;
  blocksDoor: boolean;
  overlappingNames: string[];
  hasWarning: boolean;
  message: string;
}

export interface RoomClearanceReport {
  byItemId: Record<string, ItemIssue>;
  totalWarnings: number;
  usedAreaM2: number;
  roomAreaM2: number;
  coveragePct: number;
  freeAreaM2: number;
}

export function getItemCornersCm(item: PlacedItem): Point2D[] {
  const rad = (item.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = item.widthCm / 2;
  const hd = item.depthCm / 2;

  const local: Point2D[] = [
    { x: -hw, z: -hd },
    { x: hw, z: -hd },
    { x: hw, z: hd },
    { x: -hw, z: hd },
  ];

  return local.map((p) => ({
    x: item.xCm + p.x * cos - p.z * sin,
    z: item.zCm + p.x * sin + p.z * cos,
  }));
}

function projectPolygon(corners: Point2D[], axis: Point2D) {
  let min = Infinity;
  let max = -Infinity;
  for (const c of corners) {
    const proj = c.x * axis.x + c.z * axis.z;
    if (proj < min) min = proj;
    if (proj > max) max = proj;
  }
  return { min, max };
}

function polygonsOverlapSAT(a: Point2D[], b: Point2D[]): boolean {
  const polys = [a, b];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const edgeX = p2.x - p1.x;
      const edgeZ = p2.z - p1.z;
      const len = Math.hypot(edgeX, edgeZ) || 1;
      const axis = { x: -edgeZ / len, z: edgeX / len };

      const projA = projectPolygon(a, axis);
      const projB = projectPolygon(b, axis);
      if (projA.max <= projB.min + 0.5 || projB.max <= projA.min + 0.5) {
        return false;
      }
    }
  }
  return true;
}

function itemIntersectsDoorSwing(item: PlacedItem, room: RoomConfig): boolean {
  // Door hinge is on the front-right/left edge (z = +room.depthCm / 2), swinging inward (-Z)
  const hingeX = Math.max(
    -room.widthCm / 2 + 10,
    Math.min(room.widthCm / 2 - room.doorWidthCm - 10, room.doorOffsetCm)
  );
  const hingeZ = room.depthCm / 2;
  const r = room.doorWidthCm;

  // Transform door quarter-circle sample points into item's local frame for exact check
  const rad = (-item.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = item.widthCm / 2;
  const hd = item.depthCm / 2;

  // Sample grid inside the inward quarter-circle door sweep
  const radii = [0.25, 0.5, 0.75, 1.0];
  const angles = [0, 0.25, 0.5, 0.75, 1.0];
  for (const rf of radii) {
    for (const af of angles) {
      const theta = af * (Math.PI / 2);
      const px = hingeX + Math.cos(theta) * (r * rf);
      const pz = hingeZ - Math.sin(theta) * (r * rf);

      const dx = px - item.xCm;
      const dz = pz - item.zCm;
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) {
        return true;
      }
    }
  }
  return false;
}

export function evaluateRoomClearance(
  items: PlacedItem[],
  room: RoomConfig
): RoomClearanceReport {
  const halfW = room.widthCm / 2;
  const halfD = room.depthCm / 2;
  const cornersMap = new Map<string, Point2D[]>();

  for (const item of items) {
    cornersMap.set(item.id, getItemCornersCm(item));
  }

  const byItemId: Record<string, ItemIssue> = {};
  let totalWarnings = 0;
  let usedAreaCm2 = 0;

  for (const item of items) {
    usedAreaCm2 += item.widthCm * item.depthCm;
    const corners = cornersMap.get(item.id) ?? [];

    const outOfBounds = corners.some(
      (c) => Math.abs(c.x) > halfW + 0.5 || Math.abs(c.z) > halfD + 0.5
    );
    const blocksDoor = itemIntersectsDoorSwing(item, room);

    const overlappingNames: string[] = [];
    for (const other of items) {
      if (other.id === item.id) continue;
      const otherCorners = cornersMap.get(other.id) ?? [];
      if (polygonsOverlapSAT(corners, otherCorners)) {
        overlappingNames.push(other.name);
      }
    }

    const reasons: string[] = [];
    if (outOfBounds) reasons.push("Lewat dinding kamar");
    if (blocksDoor) reasons.push("Halangi bukaan pintu");
    if (overlappingNames.length > 0) {
      reasons.push(`Tabrakan dgn ${overlappingNames[0]}`);
    }

    const hasWarning = reasons.length > 0;
    if (hasWarning) totalWarnings++;

    byItemId[item.id] = {
      itemId: item.id,
      outOfBounds,
      blocksDoor,
      overlappingNames,
      hasWarning,
      message: hasWarning ? reasons.join(" · ") : "Muat & aman",
    };
  }

  const roomAreaM2 = (room.widthCm * room.depthCm) / 10000;
  const usedAreaM2 = usedAreaCm2 / 10000;
  const coveragePct =
    roomAreaM2 > 0 ? Math.min(100, Math.round((usedAreaM2 / roomAreaM2) * 100)) : 0;
  const freeAreaM2 = Math.max(0, roomAreaM2 - usedAreaM2);

  return {
    byItemId,
    totalWarnings,
    usedAreaM2,
    roomAreaM2,
    coveragePct,
    freeAreaM2,
  };
}
