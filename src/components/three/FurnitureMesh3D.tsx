"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { FINISH_SWATCHES, type PlacedItem } from "@/lib/room-types";
import { roomActions } from "@/lib/room-store";

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const NOOP_RAYCAST = () => null;
const MAX_STAGE_OFFSET_METERS = 2.6;
const SNAP_STEP_CM = 2;

function cmToMeters(cm: number): number {
  return cm / 100;
}

function normalizeAngleDelta(deltaRad: number): number {
  let normalized = deltaRad;
  while (normalized > Math.PI) normalized -= Math.PI * 2;
  while (normalized < -Math.PI) normalized += Math.PI * 2;
  return normalized;
}

function clampFloorMeters(meters: number): number {
  return Math.max(
    -MAX_STAGE_OFFSET_METERS,
    Math.min(MAX_STAGE_OFFSET_METERS, meters)
  );
}

function snapMetersToCm(meters: number): number {
  return Math.round((meters * 100) / SNAP_STEP_CM) * SNAP_STEP_CM;
}

interface DragSession {
  pointerId: number;
  grabOffsetXMeters: number;
  grabOffsetZMeters: number;
}

interface FurnitureMesh3DProps {
  item: PlacedItem;
  isSelected: boolean;
  hasWarning: boolean;
  reducedMotion: boolean;
  onSetOrbitEnabled: (enabled: boolean) => void;
}

export function FurnitureMesh3D({
  item,
  isSelected,
  hasWarning,
  reducedMotion,
  onSetOrbitEnabled,
}: FurnitureMesh3DProps) {
  const { camera, gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const currentRotationRadRef = useRef((item.rotationDeg * Math.PI) / 180);
  const dragSessionRef = useRef<DragSession | null>(null);

  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerNdcRef = useRef(new THREE.Vector2());
  const hitPointRef = useRef(new THREE.Vector3());

  const widthM = cmToMeters(item.widthCm);
  const depthM = cmToMeters(item.depthCm);
  const heightM = cmToMeters(item.heightCm);
  const swatch = FINISH_SWATCHES[item.finish] ?? FINISH_SWATCHES.oak;

  useEffect(() => {
    if (!dragSessionRef.current && groupRef.current) {
      groupRef.current.position.set(
        cmToMeters(item.xCm),
        0,
        cmToMeters(item.zCm)
      );
    }
  }, [item.xCm, item.zCm]);

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(rawDelta, 0.05);
    const targetRad = (item.rotationDeg * Math.PI) / 180;
    const diff = normalizeAngleDelta(targetRad - currentRotationRadRef.current);

    if (reducedMotion) {
      currentRotationRadRef.current = targetRad;
    } else {
      currentRotationRadRef.current += diff * (1 - Math.exp(-18 * dt));
    }
    group.rotation.y = currentRotationRadRef.current;
  });

  const intersectFloorAtPointer = (
    clientX: number,
    clientY: number
  ): THREE.Vector3 | null => {
    const rect = gl.domElement.getBoundingClientRect();
    pointerNdcRef.current.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycasterRef.current.setFromCamera(pointerNdcRef.current, camera);
    return raycasterRef.current.ray.intersectPlane(
      FLOOR_PLANE,
      hitPointRef.current
    );
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onSetOrbitEnabled(false);
    roomActions.selectItem(item.id);

    (event.target as Element & { setPointerCapture?: (id: number) => void })
      .setPointerCapture?.(event.pointerId);

    const floorHit = intersectFloorAtPointer(event.clientX, event.clientY);
    const itemXMeters = cmToMeters(item.xCm);
    const itemZMeters = cmToMeters(item.zCm);

    dragSessionRef.current = {
      pointerId: event.pointerId,
      grabOffsetXMeters: floorHit ? itemXMeters - floorHit.x : 0,
      grabOffsetZMeters: floorHit ? itemZMeters - floorHit.z : 0,
    };
    document.body.style.cursor = "grabbing";
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    event.stopPropagation();
    const floorHit = intersectFloorAtPointer(event.clientX, event.clientY);
    if (!floorHit || !groupRef.current) return;

    const clampedXMeters = clampFloorMeters(
      floorHit.x + session.grabOffsetXMeters
    );
    const clampedZMeters = clampFloorMeters(
      floorHit.z + session.grabOffsetZMeters
    );

    const snappedXCm = snapMetersToCm(clampedXMeters);
    const snappedZCm = snapMetersToCm(clampedZMeters);

    groupRef.current.position.set(
      cmToMeters(snappedXCm),
      0,
      cmToMeters(snappedZCm)
    );
    roomActions.moveItem(item.id, snappedXCm, snappedZCm);
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (!dragSessionRef.current) return;
    event.stopPropagation();
    (event.target as Element & { releasePointerCapture?: (id: number) => void })
      .releasePointerCapture?.(event.pointerId);
    dragSessionRef.current = null;
    onSetOrbitEnabled(true);
    document.body.style.cursor = "auto";
  };

  const outlineColor = hasWarning
    ? "#c2410c"
    : isSelected
      ? "#d94e28"
      : "#78756e";

  return (
    <group
      ref={groupRef}
      position={[cmToMeters(item.xCm), 0, cmToMeters(item.zCm)]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerOver={(event) => {
        event.stopPropagation();
        if (!dragSessionRef.current) {
          document.body.style.cursor = "grab";
        }
      }}
      onPointerLeave={() => {
        if (!dragSessionRef.current) {
          document.body.style.cursor = "auto";
        }
      }}
    >
      <mesh position={[0, heightM / 2, 0]} visible={false}>
        <boxGeometry args={[widthM, heightM, depthM]} />
        <meshBasicMaterial />
      </mesh>

      {(isSelected || hasWarning) && (
        <SelectionFootprintOverlay
          widthM={widthM}
          depthM={depthM}
          color={outlineColor}
          hasWarning={hasWarning}
        />
      )}

      <FurnitureSilhouette
        category={item.category}
        widthM={widthM}
        depthM={depthM}
        heightM={heightM}
        bodyColor={swatch.colorHex}
        legColor={swatch.legColorHex}
        roughness={swatch.roughness}
      />
    </group>
  );
}

function SelectionFootprintOverlay({
  widthM,
  depthM,
  color,
  hasWarning,
}: {
  widthM: number;
  depthM: number;
  color: string;
  hasWarning: boolean;
}) {
  return (
    <group position={[0, 0.004, 0]} raycast={NOOP_RAYCAST}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[widthM + 0.06, depthM + 0.06]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hasWarning ? 0.24 : 0.14}
        />
      </mesh>
      <mesh
        position={[0, 0.002, depthM / 2 + 0.045]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[0.032, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

interface SilhouetteProps {
  widthM: number;
  depthM: number;
  heightM: number;
  bodyColor: string;
  legColor: string;
  roughness: number;
}

function FurnitureSilhouette({
  category,
  ...dimensions
}: SilhouetteProps & { category: PlacedItem["category"] }) {
  switch (category) {
    case "desk":
      return <DeskSilhouette {...dimensions} />;
    case "bed":
      return <BedSilhouette {...dimensions} />;
    case "wardrobe":
      return <WardrobeSilhouette {...dimensions} />;
    case "chair":
      return <ChairSilhouette {...dimensions} />;
    case "shelf":
      return <ShelfSilhouette {...dimensions} />;
    default:
      return <ApplianceSilhouette {...dimensions} />;
  }
}

function DeskSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  legColor,
  roughness,
}: SilhouetteProps) {
  const topThickness = Math.min(0.035, heightM * 0.06);
  const legHeight = Math.max(0.05, heightM - topThickness);
  const legInsetX = Math.max(0.04, widthM / 2 - 0.045);
  const legInsetZ = Math.max(0.04, depthM / 2 - 0.045);

  const legPositions: Array<[number, number, number]> = [
    [-legInsetX, legHeight / 2, -legInsetZ],
    [legInsetX, legHeight / 2, -legInsetZ],
    [-legInsetX, legHeight / 2, legInsetZ],
    [legInsetX, legHeight / 2, legInsetZ],
  ];

  return (
    <group raycast={NOOP_RAYCAST}>
      <RoundedBox
        args={[widthM, topThickness, depthM]}
        radius={0.008}
        smoothness={3}
        position={[0, heightM - topThickness / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={roughness} />
      </RoundedBox>

      {legPositions.map(([lx, ly, lz], index) => (
        <mesh key={index} position={[lx, ly, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.035, legHeight, 0.035]} />
          <meshStandardMaterial
            color={legColor}
            roughness={0.45}
            metalness={0.35}
          />
        </mesh>
      ))}

      <mesh position={[0, legHeight * 0.65, -legInsetZ]} castShadow>
        <boxGeometry args={[Math.max(0.05, widthM - 0.09), 0.03, 0.025]} />
        <meshStandardMaterial
          color={legColor}
          roughness={0.45}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

function BedSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  roughness,
}: SilhouetteProps) {
  const baseHeight = heightM * 0.42;
  const mattressHeight = heightM * 0.46;
  const headboardHeight = Math.min(0.95, heightM + 0.36);
  const hasTwinPillows = widthM >= 1.25;
  const pillowOffsets = hasTwinPillows ? [-widthM * 0.23, widthM * 0.23] : [0];

  return (
    <group raycast={NOOP_RAYCAST}>
      <RoundedBox
        args={[widthM, baseHeight, depthM]}
        radius={0.015}
        smoothness={3}
        position={[0, baseHeight / 2 + 0.04, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={roughness} />
      </RoundedBox>

      <RoundedBox
        args={[widthM, headboardHeight, 0.06]}
        radius={0.015}
        smoothness={3}
        position={[0, headboardHeight / 2, -depthM / 2 + 0.03]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={roughness} />
      </RoundedBox>

      <RoundedBox
        args={[widthM * 0.96, mattressHeight, depthM * 0.94]}
        radius={0.03}
        smoothness={4}
        position={[0, baseHeight + mattressHeight / 2 + 0.03, 0.02]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f6f4ef" roughness={0.82} />
      </RoundedBox>

      <RoundedBox
        args={[widthM * 0.97, mattressHeight * 0.32, depthM * 0.34]}
        radius={0.02}
        smoothness={3}
        position={[0, baseHeight + mattressHeight + 0.02, depthM * 0.25]}
        castShadow
      >
        <meshStandardMaterial color="#ded9ce" roughness={0.86} />
      </RoundedBox>

      {pillowOffsets.map((px, index) => (
        <RoundedBox
          key={index}
          args={[hasTwinPillows ? widthM * 0.38 : widthM * 0.62, 0.09, 0.28]}
          radius={0.035}
          smoothness={3}
          position={[px, baseHeight + mattressHeight + 0.055, -depthM / 2 + 0.24]}
          castShadow
        >
          <meshStandardMaterial color="#ffffff" roughness={0.78} />
        </RoundedBox>
      ))}
    </group>
  );
}

function WardrobeSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  legColor,
  roughness,
}: SilhouetteProps) {
  const doorWidth = (widthM - 0.05) / 2;
  const doorOffsets = [-doorWidth / 2 - 0.006, doorWidth / 2 + 0.006];
  const handleOffsets = [-0.035, 0.035];

  return (
    <group raycast={NOOP_RAYCAST}>
      <RoundedBox
        args={[widthM, heightM, depthM]}
        radius={0.012}
        smoothness={3}
        position={[0, heightM / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={roughness} />
      </RoundedBox>

      {doorOffsets.map((dx, index) => (
        <mesh
          key={index}
          position={[dx, heightM / 2 + 0.02, depthM / 2 + 0.008]}
          castShadow
        >
          <boxGeometry args={[doorWidth, heightM - 0.08, 0.016]} />
          <meshStandardMaterial color={bodyColor} roughness={roughness * 0.92} />
        </mesh>
      ))}

      {handleOffsets.map((hx, index) => (
        <mesh key={index} position={[hx, heightM * 0.52, depthM / 2 + 0.024]}>
          <boxGeometry args={[0.012, Math.min(0.26, heightM * 0.18), 0.016]} />
          <meshStandardMaterial
            color={legColor}
            roughness={0.35}
            metalness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function ChairSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  legColor,
}: SilhouetteProps) {
  const seatY = Math.min(0.48, heightM * 0.52);
  const seatWidth = widthM * 0.82;
  const seatDepth = depthM * 0.8;
  const backHeight = Math.max(0.24, heightM - seatY);

  return (
    <group raycast={NOOP_RAYCAST}>
      <mesh position={[0, seatY / 2, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.028, seatY, 16]} />
        <meshStandardMaterial
          color={legColor}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>

      {[0, 1, 2, 3, 4].map((armIndex) => {
        const angle = (armIndex / 5) * Math.PI * 2;
        return (
          <mesh
            key={armIndex}
            position={[
              Math.sin(angle) * (widthM * 0.22),
              0.035,
              Math.cos(angle) * (depthM * 0.22),
            ]}
            rotation={[0, angle, 0]}
            castShadow
          >
            <boxGeometry args={[0.03, 0.025, widthM * 0.44]} />
            <meshStandardMaterial
              color={legColor}
              metalness={0.4}
              roughness={0.4}
            />
          </mesh>
        );
      })}

      <RoundedBox
        args={[seatWidth, 0.06, seatDepth]}
        radius={0.02}
        smoothness={3}
        position={[0, seatY, 0.02]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={0.72} />
      </RoundedBox>

      <RoundedBox
        args={[seatWidth * 0.92, backHeight * 0.78, 0.045]}
        radius={0.02}
        smoothness={3}
        position={[0, seatY + backHeight * 0.48, -seatDepth / 2 + 0.03]}
        castShadow
      >
        <meshStandardMaterial color={bodyColor} roughness={0.72} />
      </RoundedBox>
    </group>
  );
}

function ShelfSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  roughness,
}: SilhouetteProps) {
  const shelfLevels = 4;
  const sideOffsets = [-widthM / 2 + 0.015, widthM / 2 - 0.015];

  return (
    <group raycast={NOOP_RAYCAST}>
      {sideOffsets.map((sx, index) => (
        <mesh key={index} position={[sx, heightM / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.026, heightM, depthM]} />
          <meshStandardMaterial color={bodyColor} roughness={roughness} />
        </mesh>
      ))}

      {Array.from({ length: shelfLevels }).map((_, index) => {
        const sy = 0.08 + (index / (shelfLevels - 1)) * (heightM - 0.12);
        return (
          <mesh key={index} position={[0, sy, 0]} castShadow receiveShadow>
            <boxGeometry args={[widthM - 0.02, 0.022, depthM - 0.01]} />
            <meshStandardMaterial color={bodyColor} roughness={roughness} />
          </mesh>
        );
      })}
    </group>
  );
}

function ApplianceSilhouette({
  widthM,
  depthM,
  heightM,
  bodyColor,
  legColor,
  roughness,
}: SilhouetteProps) {
  return (
    <group raycast={NOOP_RAYCAST}>
      <RoundedBox
        args={[widthM, heightM - 0.02, depthM]}
        radius={0.02}
        smoothness={4}
        position={[0, heightM / 2 + 0.01, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={bodyColor}
          roughness={roughness * 0.8}
          metalness={0.08}
        />
      </RoundedBox>
      <mesh position={[widthM * 0.32, heightM * 0.78, depthM / 2 + 0.01]}>
        <boxGeometry args={[0.14, 0.018, 0.018]} />
        <meshStandardMaterial color={legColor} metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}
