"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Grid3x3, Move, RotateCcw } from "lucide-react";
import { evaluateRoomClearance } from "@/lib/clearance-math";
import { generateSampleRoomPhotoDataUrl } from "@/lib/room-presets";
import { roomActions, useRoomStore } from "@/lib/room-store";
import type { PhotoCalibration, RoomConfig } from "@/lib/room-types";
import { FurnitureMesh3D } from "./FurnitureMesh3D";

const NOOP_RAYCAST = () => null;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computePhotoCameraPose(
  calibration: PhotoCalibration,
  mobilePullback: number
) {
  const tiltRad = (calibration.cameraTiltDeg * Math.PI) / 180;
  const distanceM = calibration.cameraDistanceCm / 100 + mobilePullback;
  const heightM = calibration.cameraHeightCm / 100;

  return {
    position: new THREE.Vector3(
      0,
      heightM + Math.sin(tiltRad) * distanceM * 0.35,
      Math.cos(tiltRad) * distanceM
    ),
    target: new THREE.Vector3(0, heightM * 0.22, -0.15),
  };
}

function computeMaquetteCameraPose(
  room: RoomConfig,
  mobilePullback: number
) {
  const maxDimM = Math.max(room.widthCm, room.depthCm) / 100;
  const distance = maxDimM * 1.42 + mobilePullback;

  return {
    position: new THREE.Vector3(
      distance * 0.72,
      distance * 0.84,
      distance * 0.88
    ),
    target: new THREE.Vector3(0, 0.32, 0),
  };
}

interface ProjectedDimensionBadge {
  visible: boolean;
  xPct: number;
  yPct: number;
  text: string;
  isWarning: boolean;
}

function StageCameraAndOverlayProjector({
  controlsRef,
  resetSignal,
  reducedMotion,
  onProjectBadge,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetSignal: number;
  reducedMotion: boolean;
  onProjectBadge: (badge: ProjectedDimensionBadge) => void;
}) {
  const { step, mode, calibration, room, items, selectedItemId } =
    useRoomStore();
  const prevModeRef = useRef(mode);
  const needsSnapRef = useRef(true);
  const projectionVecRef = useRef(new THREE.Vector3());

  const report = useMemo(
    () => evaluateRoomClearance(items, room),
    [items, room]
  );

  useEffect(() => {
    if (resetSignal > 0) {
      needsSnapRef.current = true;
    }
  }, [resetSignal]);

  useEffect(() => {
    if (prevModeRef.current !== mode) {
      prevModeRef.current = mode;
      needsSnapRef.current = true;
    }
  }, [mode]);

  useFrame((state, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(rawDelta, 0.05);
    const aspect = state.size.width / Math.max(1, state.size.height);
    const mobilePullback = aspect < 1.0 ? (1.0 - aspect) * 1.15 : 0;

    if (mode === "photo") {
      const pose = computePhotoCameraPose(calibration, mobilePullback);
      const speed = reducedMotion ? 25 : 14;
      state.camera.position.lerp(pose.position, 1 - Math.exp(-speed * dt));
      controls.target.lerp(pose.target, 1 - Math.exp(-speed * dt));
      controls.update();
      needsSnapRef.current = false;
    } else if (needsSnapRef.current) {
      const pose = computeMaquetteCameraPose(room, mobilePullback);

      if (reducedMotion) {
        state.camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        controls.update();
        needsSnapRef.current = false;
      } else {
        state.camera.position.lerp(pose.position, 1 - Math.exp(-10 * dt));
        controls.target.lerp(pose.target, 1 - Math.exp(-10 * dt));
        controls.update();
        if (state.camera.position.distanceTo(pose.position) < 0.03) {
          needsSnapRef.current = false;
        }
      }
    }

    const selectedItem = items.find((item) => item.id === selectedItemId);
    if (!selectedItem || step === "calibrate-photo") {
      onProjectBadge({
        visible: false,
        xPct: 50,
        yPct: 50,
        text: "",
        isWarning: false,
      });
      return;
    }

    projectionVecRef.current.set(
      selectedItem.xCm / 100,
      selectedItem.heightCm / 100 + 0.14,
      selectedItem.zCm / 100
    );
    projectionVecRef.current.project(state.camera);

    const issue = report.byItemId[selectedItem.id];
    const isWarning = mode === "maquette" && Boolean(issue?.hasWarning);

    onProjectBadge({
      visible: projectionVecRef.current.z < 1,
      xPct: (projectionVecRef.current.x * 0.5 + 0.5) * 100,
      yPct: (-projectionVecRef.current.y * 0.5 + 0.5) * 100,
      text: `${selectedItem.widthCm} × ${selectedItem.depthCm} cm`,
      isWarning,
    });
  });

  return null;
}

function CeramicTileGrid({
  tileSizeCm,
  yawDeg,
  visible,
  highlightCenterTile,
}: {
  tileSizeCm: number;
  yawDeg: number;
  visible: boolean;
  highlightCenterTile: boolean;
}) {
  const stepM = tileSizeCm / 100;

  const geometry = useMemo(() => {
    const halfSpan = 2.4;
    const lineCount = Math.floor(halfSpan / stepM);
    const positions: number[] = [];

    for (let index = -lineCount; index <= lineCount; index++) {
      const coord = index * stepM;
      positions.push(-halfSpan, 0, coord, halfSpan, 0, coord);
      positions.push(coord, 0, -halfSpan, coord, 0, halfSpan);
    }

    const bufferGeometry = new THREE.BufferGeometry();
    bufferGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    return bufferGeometry;
  }, [stepM]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  if (!visible) return null;

  return (
    <group
      position={[0, 0.002, 0]}
      rotation={[0, (yawDeg * Math.PI) / 180, 0]}
      raycast={NOOP_RAYCAST}
    >
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color="#d94e28"
          transparent
          opacity={highlightCenterTile ? 0.62 : 0.35}
        />
      </lineSegments>

      {highlightCenterTile && (
        <mesh
          position={[stepM / 2, 0.002, stepM / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[stepM * 0.96, stepM * 0.96]} />
          <meshBasicMaterial color="#d94e28" transparent opacity={0.28} />
        </mesh>
      )}
    </group>
  );
}

function ArchitecturalRoomMaquette() {
  const { room } = useRoomStore();
  const widthM = room.widthCm / 100;
  const depthM = room.depthCm / 100;
  const wallHeightM = room.wallHeightCm / 100;
  const doorWidthM = room.doorWidthCm / 100;
  const hingeX = clamp(
    room.doorOffsetCm / 100,
    -widthM / 2 + 0.1,
    widthM / 2 - doorWidthM - 0.1
  );

  const floorGridGeo = useMemo(() => {
    const gridStep = 0.4;
    const points: number[] = [];

    for (let x = -widthM / 2; x <= widthM / 2 + 0.001; x += gridStep) {
      points.push(x, 0, -depthM / 2, x, 0, depthM / 2);
    }
    for (let z = -depthM / 2; z <= depthM / 2 + 0.001; z += gridStep) {
      points.push(-widthM / 2, 0, z, widthM / 2, 0, z);
    }

    const bufferGeometry = new THREE.BufferGeometry();
    bufferGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(points, 3)
    );
    return bufferGeometry;
  }, [widthM, depthM]);

  useEffect(() => {
    return () => floorGridGeo.dispose();
  }, [floorGridGeo]);

  return (
    <group raycast={NOOP_RAYCAST}>
      <mesh position={[0, -0.025, 0]} receiveShadow>
        <boxGeometry args={[widthM, 0.05, depthM]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.85} />
      </mesh>

      <lineSegments position={[0, 0.002, 0]} geometry={floorGridGeo}>
        <lineBasicMaterial color="#c4beb2" transparent opacity={0.6} />
      </lineSegments>

      <mesh position={[0, wallHeightM / 2, -depthM / 2 - 0.03]} receiveShadow>
        <boxGeometry args={[widthM + 0.06, wallHeightM, 0.06]} />
        <meshStandardMaterial color="#f6f4ef" roughness={0.9} />
      </mesh>
      <mesh position={[-widthM / 2 - 0.03, wallHeightM / 2, 0]} receiveShadow>
        <boxGeometry args={[0.06, wallHeightM, depthM + 0.06]} />
        <meshStandardMaterial color="#efece5" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.015, depthM / 2 + 0.015]}>
        <boxGeometry args={[widthM + 0.06, 0.03, 0.03]} />
        <meshStandardMaterial color="#b8b2a6" roughness={0.7} />
      </mesh>
      <mesh position={[widthM / 2 + 0.015, 0.015, 0]}>
        <boxGeometry args={[0.03, 0.03, depthM + 0.06]} />
        <meshStandardMaterial color="#b8b2a6" roughness={0.7} />
      </mesh>

      <group position={[hingeX, 0.003, depthM / 2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[doorWidthM, 32, 0, Math.PI / 2]} />
          <meshBasicMaterial
            color="#d94e28"
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0.015, 0.45, -doorWidthM / 2]}>
          <boxGeometry args={[0.03, 0.9, doorWidthM]} />
          <meshStandardMaterial
            color="#d94e28"
            transparent
            opacity={0.32}
            roughness={0.5}
          />
        </mesh>
      </group>
    </group>
  );
}

function RoomLightingRig() {
  return (
    <>
      <ambientLight intensity={0.74} />
      <directionalLight
        position={[2.8, 5.2, 3.2]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={18}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0005}
      />

      <Environment resolution={128}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#fffdf8"
            position={[0, 5, 0]}
            scale={[8, 6, 1]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#f3efe6"
            position={[-4, 2, 2]}
            scale={[5, 3, 1]}
            rotation={[0, Math.PI / 2, 0]}
          />
        </group>
      </Environment>
    </>
  );
}

function CalibrationTouchOverlay({
  gridYawDeg,
  cameraTiltDeg,
}: {
  gridYawDeg: number;
  cameraTiltDeg: number;
}) {
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startYaw: number;
    startTilt: number;
  } | null>(null);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startYaw: gridYawDeg,
      startTilt: cameraTiltDeg,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - session.startX;
    const deltaY = event.clientY - session.startY;

    const nextYaw = clamp(Math.round(session.startYaw + deltaX * 0.22), -45, 45);
    const nextTilt = clamp(
      Math.round(session.startTilt + deltaY * 0.16),
      10,
      52
    );

    roomActions.updateCalibration({
      gridYawDeg: nextYaw,
      cameraTiltDeg: nextTilt,
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragSessionRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragSessionRef.current = null;
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute inset-0 z-20 flex cursor-move items-start justify-center p-3"
    >
      <div className="flex items-center gap-2 rounded-full bg-[#18191b]/88 px-3.5 py-1.5 text-[12px] font-medium text-[#fbfaf7] backdrop-blur-xs">
        <Move className="size-3.5 text-[#f59e0b]" />
        <span>Geser jari di foto untuk sejajarkan kotak keramik</span>
      </div>
    </div>
  );
}

function WorkspaceStageTopControls({
  mode,
  tileSizeCm,
  room,
  onResetCamera,
}: {
  mode: "photo" | "maquette";
  tileSizeCm: number;
  room: RoomConfig;
  onResetCamera: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-2.5 sm:p-4">
      {mode === "photo" ? (
        <button
          type="button"
          onClick={() => roomActions.openPhotoCalibration()}
          className="pointer-events-auto flex h-8 items-center gap-1.5 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7]/92 px-2.5 text-[12px] font-medium text-[#18191b] active:translate-y-[1px]"
        >
          <Grid3x3 className="size-3.5 text-[#d94e28]" />
          <span>Atur Ubin ({tileSizeCm}cm)</span>
        </button>
      ) : (
        <div className="rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7]/92 px-2.5 py-1 font-mono text-[11.5px] font-medium tabular-nums text-[#18191b]">
          Kamar {(room.widthCm / 100).toFixed(1)} ×{" "}
          {(room.depthCm / 100).toFixed(1)} m
        </div>
      )}

      {mode === "maquette" && (
        <button
          type="button"
          onClick={onResetCamera}
          className="pointer-events-auto flex h-8 items-center gap-1.5 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7]/92 px-2.5 text-[12px] font-medium text-[#18191b] active:translate-y-[1px]"
        >
          <RotateCcw className="size-3.5" />
          <span>Reset Sudut</span>
        </button>
      )}
    </div>
  );
}

export function RoomStageCanvas({
  stageRef,
}: {
  stageRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const { step, mode, room, calibration, photoUrl, items, selectedItemId } =
    useRoomStore();

  const orbitControlsRef = useRef<OrbitControlsImpl | null>(null);
  const dimensionBadgeRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    const sampleUrl = generateSampleRoomPhotoDataUrl("kos-cerah");
    roomActions.hydrateFromStorage(sampleUrl);

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  const handleSetOrbitEnabled = useCallback((enabled: boolean) => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = enabled;
    }
  }, []);

  const handleProjectBadge = useCallback((badge: ProjectedDimensionBadge) => {
    const badgeElement = dimensionBadgeRef.current;
    if (!badgeElement) return;
    if (!badge.visible) {
      badgeElement.style.opacity = "0";
      return;
    }
    const clampedX = clamp(badge.xPct, 12, 88);
    const clampedY = clamp(badge.yPct, 12, 86);
    badgeElement.style.opacity = "1";
    badgeElement.style.left = `${clampedX.toFixed(1)}%`;
    badgeElement.style.top = `${clampedY.toFixed(1)}%`;
    badgeElement.textContent = badge.text;
    badgeElement.dataset.warn = badge.isWarning ? "true" : "false";
  }, []);

  const report = useMemo(
    () => evaluateRoomClearance(items, room),
    [items, room]
  );

  const isCalibrating = step === "calibrate-photo";

  return (
    <div
      ref={stageRef}
      className="relative h-full w-full overflow-hidden bg-[#eae6de] select-none touch-none"
    >
      {mode === "photo" && photoUrl && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <Image
            src={photoUrl}
            alt="Foto sudut kamar"
            fill
            sizes="100vw"
            unoptimized
            className="object-cover"
          />
        </div>
      )}

      {isCalibrating ? (
        <CalibrationTouchOverlay
          gridYawDeg={calibration.gridYawDeg}
          cameraTiltDeg={calibration.cameraTiltDeg}
        />
      ) : (
        <WorkspaceStageTopControls
          mode={mode}
          tileSizeCm={calibration.tileSizeCm}
          room={room}
          onResetCamera={() => setResetSignal((count) => count + 1)}
        />
      )}

      <div
        ref={dimensionBadgeRef}
        data-warn="false"
        style={{ opacity: 0, left: "50%", top: "40%" }}
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#18191b]/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap tabular-nums text-[#fbfaf7] transition-opacity duration-120 data-[warn=true]:bg-[#c2410c]"
      />

      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [0, 1.8, 3.1], fov: 44, near: 0.08, far: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        onPointerMissed={() => {
          if (!isCalibrating) roomActions.selectItem(null);
        }}
        className="relative z-10 h-full w-full"
      >
        {mode === "maquette" && (
          <color attach="background" args={["#eae6de"]} />
        )}

        <RoomLightingRig />

        {mode === "photo" ? (
          <>
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0, 0]}
              receiveShadow
            >
              <planeGeometry args={[12, 12]} />
              <shadowMaterial transparent opacity={0.32} color="#1f1d1a" />
            </mesh>
            <CeramicTileGrid
              tileSizeCm={calibration.tileSizeCm}
              yawDeg={calibration.gridYawDeg}
              visible={isCalibrating || calibration.showTileGrid}
              highlightCenterTile={isCalibrating}
            />
          </>
        ) : (
          <ArchitecturalRoomMaquette />
        )}

        {!isCalibrating && (
          <Suspense fallback={null}>
            {items.map((item) => {
              const issue = report.byItemId[item.id];
              return (
                <FurnitureMesh3D
                  key={item.id}
                  item={item}
                  isSelected={item.id === selectedItemId}
                  hasWarning={mode === "maquette" && Boolean(issue?.hasWarning)}
                  reducedMotion={reducedMotion}
                  onSetOrbitEnabled={handleSetOrbitEnabled}
                />
              );
            })}
          </Suspense>
        )}

        <OrbitControls
          ref={orbitControlsRef}
          makeDefault
          enabled={mode === "maquette" && !isCalibrating}
          enablePan={mode === "maquette"}
          enableDamping={!reducedMotion}
          dampingFactor={0.08}
          minDistance={1.6}
          maxDistance={9.5}
          minPolarAngle={0.18}
          maxPolarAngle={Math.PI / 2.08}
        />

        <StageCameraAndOverlayProjector
          controlsRef={orbitControlsRef}
          resetSignal={resetSignal}
          reducedMotion={reducedMotion}
          onProjectBadge={handleProjectBadge}
        />
      </Canvas>
    </div>
  );
}
