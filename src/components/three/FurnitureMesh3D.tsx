"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  FINISH_SWATCHES,
  type PlacedItem,
} from "@/lib/room-types";
import { roomActions } from "@/lib/room-store";

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const NOOP_RAYCAST = () => null;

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
  const currentRotRef = useRef((item.rotationDeg * Math.PI) / 180);

  const dragStateRef = useRef<{
    pointerId: number;
    grabOffsetX: number; // meters
    grabOffsetZ: number; // meters
  } | null>(null);

  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerNdcRef = useRef(new THREE.Vector2());
  const hitPointRef = useRef(new THREE.Vector3());

  // Dimensions converted from cm to meters (100 cm = 1.0 unit)
  const w = item.widthCm / 100;
  const d = item.depthCm / 100;
  const h = item.heightCm / 100;
  const swatch = FINISH_SWATCHES[item.finish] ?? FINISH_SWATCHES.oak;

  // Keep non-dragged position synced & smoothly interpolate rotation (critically damped, zero bounce)
  useEffect(() => {
    if (!dragStateRef.current && groupRef.current) {
      groupRef.current.position.set(item.xCm / 100, 0, item.zCm / 100);
    }
  }, [item.xCm, item.zCm]);

  useFrame((_, rawDelta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(rawDelta, 0.05);
    const targetRad = (item.rotationDeg * Math.PI) / 180;

    // Shortest angular delta so rotating 315 -> 0 doesn't spin backwards 315 deg
    let diff = targetRad - currentRotRef.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (reducedMotion) {
      currentRotRef.current = targetRad;
    } else {
      currentRotRef.current += diff * (1 - Math.exp(-18 * dt));
    }
    grp.rotation.y = currentRotRef.current;
  });

  const computeFloorHit = (clientX: number, clientY: number): THREE.Vector3 | null => {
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

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onSetOrbitEnabled(false);
    roomActions.selectItem(item.id);

    (e.target as Element & { setPointerCapture?: (id: number) => void })
      .setPointerCapture?.(e.pointerId);

    const hit = computeFloorHit(e.clientX, e.clientY);
    const curX = item.xCm / 100;
    const curZ = item.zCm / 100;

    dragStateRef.current = {
      pointerId: e.pointerId,
      grabOffsetX: hit ? curX - hit.x : 0,
      grabOffsetZ: hit ? curZ - hit.z : 0,
    };
    document.body.style.cursor = "grabbing";
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current || dragStateRef.current.pointerId !== e.pointerId) {
      return;
    }
    e.stopPropagation();
    const hit = computeFloorHit(e.clientX, e.clientY);
    if (!hit || !groupRef.current) return;

    // 1:1 tracking along floor plane with subtle 2cm precision rounding
    const nextXMeters = Math.max(-2.6, Math.min(2.6, hit.x + dragStateRef.current.grabOffsetX));
    const nextZMeters = Math.max(-2.6, Math.min(2.6, hit.z + dragStateRef.current.grabOffsetZ));

    const snappedXCm = Math.round((nextXMeters * 100) / 2) * 2;
    const snappedZCm = Math.round((nextZMeters * 100) / 2) * 2;

    groupRef.current.position.set(snappedXCm / 100, 0, snappedZCm / 100);
    roomActions.moveItem(item.id, snappedXCm, snappedZCm);
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    (e.target as Element & { releasePointerCapture?: (id: number) => void })
      .releasePointerCapture?.(e.pointerId);
    dragStateRef.current = null;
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
      position={[item.xCm / 100, 0, item.zCm / 100]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!dragStateRef.current) {
          document.body.style.cursor = "grab";
        }
      }}
      onPointerLeave={() => {
        if (!dragStateRef.current) {
          document.body.style.cursor = "auto";
        }
      }}
    >
      {/* Invisible full-bounding-box hit proxy so thin legs/shelves are effortless to grab with a thumb */}
      <mesh position={[0, h / 2, 0]} visible={false}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial />
      </mesh>

      {/* Architectural Footprint Selection / Collision Frame on Floor */}
      {(isSelected || hasWarning) && (
        <group position={[0, 0.004, 0]} raycast={NOOP_RAYCAST}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w + 0.06, d + 0.06]} />
            <meshBasicMaterial
              color={outlineColor}
              transparent
              opacity={hasWarning ? 0.24 : 0.14}
            />
          </mesh>
          {/* Front direction indicator notch so user knows which side is front */}
          <mesh position={[0, 0.002, d / 2 + 0.045]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.032, 16]} />
            <meshBasicMaterial color={outlineColor} />
          </mesh>
        </group>
      )}

      {/* Parametric Silhouette per Furniture Category */}
      <FurnitureGeometry
        category={item.category}
        w={w}
        d={d}
        h={h}
        bodyColor={swatch.colorHex}
        legColor={swatch.legColorHex}
        roughness={swatch.roughness}
      />
    </group>
  );
}

function FurnitureGeometry({
  category,
  w,
  d,
  h,
  bodyColor,
  legColor,
  roughness,
}: {
  category: PlacedItem["category"];
  w: number;
  d: number;
  h: number;
  bodyColor: string;
  legColor: string;
  roughness: number;
}) {
  if (category === "desk") {
    const topThick = Math.min(0.035, h * 0.06);
    const legH = Math.max(0.05, h - topThick);
    const legInsetX = Math.max(0.04, w / 2 - 0.045);
    const legInsetZ = Math.max(0.04, d / 2 - 0.045);

    return (
      <group raycast={NOOP_RAYCAST}>
        {/* Tabletop */}
        <RoundedBox
          args={[w, topThick, d]}
          radius={0.008}
          smoothness={3}
          position={[0, h - topThick / 2, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={roughness} />
        </RoundedBox>

        {/* 4 Powder-coated frame legs + rear crossbar */}
        {[
          [-legInsetX, legH / 2, -legInsetZ],
          [legInsetX, legH / 2, -legInsetZ],
          [-legInsetX, legH / 2, legInsetZ],
          [legInsetX, legH / 2, legInsetZ],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow receiveShadow>
            <boxGeometry args={[0.035, legH, 0.035]} />
            <meshStandardMaterial
              color={legColor}
              roughness={0.45}
              metalness={0.35}
            />
          </mesh>
        ))}
        <mesh
          position={[0, legH * 0.65, -legInsetZ]}
          castShadow
        >
          <boxGeometry args={[Math.max(0.05, w - 0.09), 0.03, 0.025]} />
          <meshStandardMaterial color={legColor} roughness={0.45} metalness={0.35} />
        </mesh>
      </group>
    );
  }

  if (category === "bed") {
    const baseH = h * 0.42;
    const mattH = h * 0.46;
    const headH = Math.min(0.95, h + 0.36);
    const twoPillows = w >= 1.25;

    return (
      <group raycast={NOOP_RAYCAST}>
        {/* Bed Frame */}
        <RoundedBox
          args={[w, baseH, d]}
          radius={0.015}
          smoothness={3}
          position={[0, baseH / 2 + 0.04, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={roughness} />
        </RoundedBox>

        {/* Headboard at back (-Z) */}
        <RoundedBox
          args={[w, headH, 0.06]}
          radius={0.015}
          smoothness={3}
          position={[0, headH / 2, -d / 2 + 0.03]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={roughness} />
        </RoundedBox>

        {/* Mattress */}
        <RoundedBox
          args={[w * 0.96, mattH, d * 0.94]}
          radius={0.03}
          smoothness={4}
          position={[0, baseH + mattH / 2 + 0.03, 0.02]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#f6f4ef" roughness={0.82} />
        </RoundedBox>

        {/* Folded duvet accent */}
        <RoundedBox
          args={[w * 0.97, mattH * 0.32, d * 0.34]}
          radius={0.02}
          smoothness={3}
          position={[0, baseH + mattH + 0.02, d * 0.25]}
          castShadow
        >
          <meshStandardMaterial color="#ded9ce" roughness={0.86} />
        </RoundedBox>

        {/* Pillows */}
        {(twoPillows ? [-w * 0.23, w * 0.23] : [0]).map((px, idx) => (
          <RoundedBox
            key={idx}
            args={[twoPillows ? w * 0.38 : w * 0.62, 0.09, 0.28]}
            radius={0.035}
            smoothness={3}
            position={[px, baseH + mattH + 0.055, -d / 2 + 0.24]}
            castShadow
          >
            <meshStandardMaterial color="#ffffff" roughness={0.78} />
          </RoundedBox>
        ))}
      </group>
    );
  }

  if (category === "wardrobe") {
    const doorW = (w - 0.05) / 2;
    return (
      <group raycast={NOOP_RAYCAST}>
        {/* Main Carcass */}
        <RoundedBox
          args={[w, h, d]}
          radius={0.012}
          smoothness={3}
          position={[0, h / 2, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={roughness} />
        </RoundedBox>

        {/* Twin Front Doors (+Z) */}
        {[-doorW / 2 - 0.006, doorW / 2 + 0.006].map((dx, idx) => (
          <mesh
            key={idx}
            position={[dx, h / 2 + 0.02, d / 2 + 0.008]}
            castShadow
          >
            <boxGeometry args={[doorW, h - 0.08, 0.016]} />
            <meshStandardMaterial color={bodyColor} roughness={roughness * 0.92} />
          </mesh>
        ))}

        {/* Vertical Minimalist Handles */}
        {[-0.035, 0.035].map((hx, idx) => (
          <mesh key={idx} position={[hx, h * 0.52, d / 2 + 0.024]}>
            <boxGeometry args={[0.012, Math.min(0.26, h * 0.18), 0.016]} />
            <meshStandardMaterial color={legColor} roughness={0.35} metalness={0.4} />
          </mesh>
        ))}
      </group>
    );
  }

  if (category === "chair") {
    const seatY = Math.min(0.48, h * 0.52);
    const seatW = w * 0.82;
    const seatD = d * 0.8;
    const backH = Math.max(0.24, h - seatY);

    return (
      <group raycast={NOOP_RAYCAST}>
        {/* Central column + star base */}
        <mesh position={[0, seatY / 2, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.028, seatY, 16]} />
          <meshStandardMaterial color={legColor} metalness={0.5} roughness={0.35} />
        </mesh>
        {[0, 1, 2, 3, 4].map((arm) => {
          const angle = (arm / 5) * Math.PI * 2;
          return (
            <mesh
              key={arm}
              position={[
                Math.sin(angle) * (w * 0.22),
                0.035,
                Math.cos(angle) * (d * 0.22),
              ]}
              rotation={[0, angle, 0]}
              castShadow
            >
              <boxGeometry args={[0.03, 0.025, w * 0.44]} />
              <meshStandardMaterial color={legColor} metalness={0.4} roughness={0.4} />
            </mesh>
          );
        })}

        {/* Seat cushion */}
        <RoundedBox
          args={[seatW, 0.06, seatD]}
          radius={0.02}
          smoothness={3}
          position={[0, seatY, 0.02]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={0.72} />
        </RoundedBox>

        {/* Backrest */}
        <RoundedBox
          args={[seatW * 0.92, backH * 0.78, 0.045]}
          radius={0.02}
          smoothness={3}
          position={[0, seatY + backH * 0.48, -seatD / 2 + 0.03]}
          castShadow
        >
          <meshStandardMaterial color={bodyColor} roughness={0.72} />
        </RoundedBox>
      </group>
    );
  }

  if (category === "shelf") {
    const levels = 4;
    return (
      <group raycast={NOOP_RAYCAST}>
        {/* Left & Right Side Uprights */}
        {[-w / 2 + 0.015, w / 2 - 0.015].map((sx, idx) => (
          <mesh key={idx} position={[sx, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.026, h, d]} />
            <meshStandardMaterial color={bodyColor} roughness={roughness} />
          </mesh>
        ))}

        {/* Horizontal Shelves */}
        {Array.from({ length: levels }).map((_, idx) => {
          const sy = 0.08 + (idx / (levels - 1)) * (h - 0.12);
          return (
            <mesh key={idx} position={[0, sy, 0]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.02, 0.022, d - 0.01]} />
              <meshStandardMaterial color={bodyColor} roughness={roughness} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // Default / Appliance (Mini-fridge / Nightstand)
  return (
    <group raycast={NOOP_RAYCAST}>
      <RoundedBox
        args={[w, h - 0.02, d]}
        radius={0.02}
        smoothness={4}
        position={[0, h / 2 + 0.01, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={bodyColor}
          roughness={roughness * 0.8}
          metalness={0.08}
        />
      </RoundedBox>
      <mesh position={[w * 0.32, h * 0.78, d / 2 + 0.01]}>
        <boxGeometry args={[0.14, 0.018, 0.018]} />
        <meshStandardMaterial color={legColor} metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}
