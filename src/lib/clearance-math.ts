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
  const halfW = item.widthCm / 2;
  const halfD = item.depthCm / 2;

  const localCorners: Point2D[] = [
    { x: -halfW, z: -halfD },
    { x: halfW, z: -halfD },
    { x: halfW, z: halfD },
    { x: -halfW, z: halfD },
  ];

  return localCorners.map((point) => ({
    x: item.xCm + point.x * cos - point.z * sin,
    z: item.zCm + point.x * sin + point.z * cos,
  }));
}

function projectPolygonOnAxis(corners: Point2D[], axis: Point2D) {
  let min = Infinity;
  let max = -Infinity;

  for (const corner of corners) {
    const projection = corner.x * axis.x + corner.z * axis.z;
    if (projection < min) min = projection;
    if (projection > max) max = projection;
  }

  return { min, max };
}

function doPolygonsOverlap(first: Point2D[], second: Point2D[]): boolean {
  const polygons = [first, second];

  for (const polygon of polygons) {
    for (let i = 0; i < polygon.length; i++) {
      const start = polygon[i];
      const end = polygon[(i + 1) % polygon.length];
      const edgeX = end.x - start.x;
      const edgeZ = end.z - start.z;
      const edgeLength = Math.hypot(edgeX, edgeZ) || 1;
      const normalAxis = { x: -edgeZ / edgeLength, z: edgeX / edgeLength };

      const projFirst = projectPolygonOnAxis(first, normalAxis);
      const projSecond = projectPolygonOnAxis(second, normalAxis);

      if (
        projFirst.max <= projSecond.min + 0.5 ||
        projSecond.max <= projFirst.min + 0.5
      ) {
        return false;
      }
    }
  }

  return true;
}

function doesItemBlockDoorSwing(item: PlacedItem, room: RoomConfig): boolean {
  const hingeX = Math.max(
    -room.widthCm / 2 + 10,
    Math.min(room.widthCm / 2 - room.doorWidthCm - 10, room.doorOffsetCm)
  );
  const hingeZ = room.depthCm / 2;
  const swingRadius = room.doorWidthCm;

  const inverseRad = (-item.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(inverseRad);
  const sin = Math.sin(inverseRad);
  const halfW = item.widthCm / 2;
  const halfD = item.depthCm / 2;

  const sampleRadii = [0.25, 0.5, 0.75, 1.0];
  const sampleAngles = [0, 0.25, 0.5, 0.75, 1.0];

  for (const radiusStep of sampleRadii) {
    for (const angleStep of sampleAngles) {
      const theta = angleStep * (Math.PI / 2);
      const worldX = hingeX + Math.cos(theta) * (swingRadius * radiusStep);
      const worldZ = hingeZ - Math.sin(theta) * (swingRadius * radiusStep);

      const deltaX = worldX - item.xCm;
      const deltaZ = worldZ - item.zCm;
      const localX = deltaX * cos - deltaZ * sin;
      const localZ = deltaX * sin + deltaZ * cos;

      if (Math.abs(localX) <= halfW && Math.abs(localZ) <= halfD) {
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
  const halfRoomW = room.widthCm / 2;
  const halfRoomD = room.depthCm / 2;
  const cornersById = new Map<string, Point2D[]>();

  for (const item of items) {
    cornersById.set(item.id, getItemCornersCm(item));
  }

  const byItemId: Record<string, ItemIssue> = {};
  let totalWarnings = 0;
  let usedAreaCm2 = 0;

  for (const item of items) {
    usedAreaCm2 += item.widthCm * item.depthCm;
    const corners = cornersById.get(item.id) ?? [];

    const outOfBounds = corners.some(
      (corner) =>
        Math.abs(corner.x) > halfRoomW + 0.5 ||
        Math.abs(corner.z) > halfRoomD + 0.5
    );
    const blocksDoor = doesItemBlockDoorSwing(item, room);

    const overlappingNames: string[] = [];
    for (const other of items) {
      if (other.id === item.id) continue;
      const otherCorners = cornersById.get(other.id) ?? [];
      if (doPolygonsOverlap(corners, otherCorners)) {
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
    roomAreaM2 > 0
      ? Math.min(100, Math.round((usedAreaM2 / roomAreaM2) * 100))
      : 0;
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
