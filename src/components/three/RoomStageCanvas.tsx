"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Grid3x3, Move, RotateCcw } from "lucide-react";
import { evaluateRoomClearance } from "@/lib/clearance-math";
import { generateSampleRoomPhotoDataUrl } from "@/lib/room-presets";
import { roomActions, useRoomStore } from "@/lib/room-store";
import { FurnitureMesh3D } from "./FurnitureMesh3D";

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
  const projVec = useRef(new THREE.Vector3());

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
      const tiltRad = (calibration.cameraTiltDeg * Math.PI) / 180;
      const distM = calibration.cameraDistanceCm / 100 + mobilePullback;
      const heightM = calibration.cameraHeightCm / 100;

      const desiredPos = new THREE.Vector3(
        0,
        heightM + Math.sin(tiltRad) * distM * 0.35,
        Math.cos(tiltRad) * distM
      );
      const desiredTarget = new THREE.Vector3(0, heightM * 0.22, -0.15);

      const speed = reducedMotion ? 25 : 14;
      state.camera.position.lerp(desiredPos, 1 - Math.exp(-speed * dt));
      controls.target.lerp(desiredTarget, 1 - Math.exp(-speed * dt));
      controls.update();
      needsSnapRef.current = false;
    } else if (needsSnapRef.current) {
      const maxDimM = Math.max(room.widthCm, room.depthCm) / 100;
      const dist = maxDimM * 1.42 + mobilePullback;
      const desiredPos = new THREE.Vector3(
        dist * 0.72,
        dist * 0.84,
        dist * 0.88
      );
      const desiredTarget = new THREE.Vector3(0, 0.32, 0);

      if (reducedMotion) {
        state.camera.position.copy(desiredPos);
        controls.target.copy(desiredTarget);
        controls.update();
        needsSnapRef.current = false;
      } else {
        state.camera.position.lerp(desiredPos, 1 - Math.exp(-10 * dt));
        controls.target.lerp(desiredTarget, 1 - Math.exp(-10 * dt));
        controls.update();
        if (state.camera.position.distanceTo(desiredPos) < 0.03) {
          needsSnapRef.current = false;
        }
      }
    }

    // Project selected item's floating Apple-Measure-style dimension ruler onto screen
    const sel = items.find((it) => it.id === selectedItemId);
    if (!sel || step === "calibrate-photo") {
      onProjectBadge({
        visible: false,
        xPct: 50,
        yPct: 50,
        text: "",
        isWarning: false,
      });
      return;
    }

    projVec.current.set(
      sel.xCm / 100,
      sel.heightCm / 100 + 0.14,
      sel.zCm / 100
    );
    projVec.current.project(state.camera);

    const issue = report.byItemId[sel.id];
    const warn = mode === "maquette" && Boolean(issue?.hasWarning);

    onProjectBadge({
      visible: projVec.current.z < 1,
      xPct: (projVec.current.x * 0.5 + 0.5) * 100,
      yPct: (-projVec.current.y * 0.5 + 0.5) * 100,
      text: `${sel.widthCm} × ${sel.depthCm} cm`,
      isWarning: warn,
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
    const count = Math.floor(halfSpan / stepM);
    const positions: number[] = [];

    for (let i = -count; i <= count; i++) {
      const coord = i * stepM;
      positions.push(-halfSpan, 0, coord, halfSpan, 0, coord);
      positions.push(coord, 0, -halfSpan, coord, 0, halfSpan);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    return geo;
  }, [stepM]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  if (!visible) return null;

  return (
    <group
      position={[0, 0.002, 0]}
      rotation={[0, (yawDeg * Math.PI) / 180, 0]}
      raycast={() => null}
    >
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color="#d94e28"
          transparent
          opacity={highlightCenterTile ? 0.62 : 0.35}
        />
      </lineSegments>

      {/* Highlighted 1-Tile Reference Square during Step 2 Calibration so user clearly sees ONE ceramic tile */}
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
  const w = room.widthCm / 100;
  const d = room.depthCm / 100;
  const h = room.wallHeightCm / 100;
  const doorW = room.doorWidthCm / 100;
  const hingeX = Math.max(
    -w / 2 + 0.1,
    Math.min(w / 2 - doorW - 0.1, room.doorOffsetCm / 100)
  );

  const floorGridGeo = useMemo(() => {
    const step = 0.4;
    const pts: number[] = [];
    for (let x = -w / 2; x <= w / 2 + 0.001; x += step) {
      pts.push(x, 0, -d / 2, x, 0, d / 2);
    }
    for (let z = -d / 2; z <= d / 2 + 0.001; z += step) {
      pts.push(-w / 2, 0, z, w / 2, 0, z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, [w, d]);

  useEffect(() => {
    return () => floorGridGeo.dispose();
  }, [floorGridGeo]);

  return (
    <group raycast={() => null}>
      <mesh position={[0, -0.025, 0]} receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.85} />
      </mesh>

      <lineSegments position={[0, 0.002, 0]} geometry={floorGridGeo}>
        <lineBasicMaterial color="#c4beb2" transparent opacity={0.6} />
      </lineSegments>

      {/* Cutaway Back & Left Walls */}
      <mesh position={[0, h / 2, -d / 2 - 0.03]} receiveShadow>
        <boxGeometry args={[w + 0.06, h, 0.06]} />
        <meshStandardMaterial color="#f6f4ef" roughness={0.9} />
      </mesh>
      <mesh position={[-w / 2 - 0.03, h / 2, 0]} receiveShadow>
        <boxGeometry args={[0.06, h, d + 0.06]} />
        <meshStandardMaterial color="#efece5" roughness={0.9} />
      </mesh>

      {/* Front & Right Low Threshold Curbs */}
      <mesh position={[0, 0.015, d / 2 + 0.015]}>
        <boxGeometry args={[w + 0.06, 0.03, 0.03]} />
        <meshStandardMaterial color="#b8b2a6" roughness={0.7} />
      </mesh>
      <mesh position={[w / 2 + 0.015, 0.015, 0]}>
        <boxGeometry args={[0.03, 0.03, d + 0.06]} />
        <meshStandardMaterial color="#b8b2a6" roughness={0.7} />
      </mesh>

      {/* Inward Door Swing Quarter-Circle Clearance Zone */}
      <group position={[hingeX, 0.003, d / 2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[doorW, 32, 0, Math.PI / 2]} />
          <meshBasicMaterial
            color="#d94e28"
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Translucent architectural maquette door leaf so furniture behind it stays 100% visible */}
        <mesh position={[0.015, 0.45, -doorW / 2]}>
          <boxGeometry args={[0.03, 0.9, doorW]} />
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

export function RoomStageCanvas({
  stageRef,
}: {
  stageRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const { step, mode, room, calibration, photoUrl, items, selectedItemId } =
    useRoomStore();

  const orbitControlsRef = useRef<OrbitControlsImpl | null>(null);
  const dimBadgeRef = useRef<HTMLDivElement | null>(null);
  const calibDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startYaw: number;
    startTilt: number;
  } | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    const sampleUrl = generateSampleRoomPhotoDataUrl("kos-cerah");
    roomActions.hydrateFromStorage(sampleUrl);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleSetOrbitEnabled = useCallback((enabled: boolean) => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = enabled;
    }
  }, []);

  // Zero-re-render floating ruler label over the active 3D item
  const handleProjectBadge = useCallback((badge: ProjectedDimensionBadge) => {
    const el = dimBadgeRef.current;
    if (!el) return;
    if (!badge.visible) {
      el.style.opacity = "0";
      return;
    }
    const cx = Math.min(88, Math.max(12, badge.xPct));
    const cy = Math.min(86, Math.max(12, badge.yPct));
    el.style.opacity = "1";
    el.style.left = `${cx.toFixed(1)}%`;
    el.style.top = `${cy.toFixed(1)}%`;
    el.textContent = badge.text;
    el.dataset.warn = badge.isWarning ? "true" : "false";
  }, []);

  const report = useMemo(
    () => evaluateRoomClearance(items, room),
    [items, room]
  );

  const isCalibrating = step === "calibrate-photo";

  // Direct 1-Finger Touch Calibration during Step 2 (Swipe on photo to align floor!)
  const handleCalibPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCalibrating) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    calibDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: calibration.gridYawDeg,
      startTilt: calibration.cameraTiltDeg,
    };
  };

  const handleCalibPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = calibDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    const nextYaw = Math.max(-45, Math.min(45, Math.round(drag.startYaw + dx * 0.22)));
    const nextTilt = Math.max(10, Math.min(52, Math.round(drag.startTilt + dy * 0.16)));

    roomActions.updateCalibration({
      gridYawDeg: nextYaw,
      cameraTiltDeg: nextTilt,
    });
  };

  const handleCalibPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!calibDragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    calibDragRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      className="relative h-full w-full overflow-hidden bg-[#eae6de] select-none touch-none"
    >
      {/* Background Room Photo */}
      {mode === "photo" && photoUrl && (
        <div className="pointer-events-none absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt="Foto sudut kamar"
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Step 2 Touch-Calibration Gesture Surface (Drag anywhere on photo to align floor grid!) */}
      {isCalibrating && (
        <div
          onPointerDown={handleCalibPointerDown}
          onPointerMove={handleCalibPointerMove}
          onPointerUp={handleCalibPointerUp}
          onPointerCancel={handleCalibPointerUp}
          className="absolute inset-0 z-20 flex cursor-move items-start justify-center p-3"
        >
          <div className="flex items-center gap-2 rounded-full bg-[#18191b]/88 px-3.5 py-1.5 text-[12px] font-medium text-[#fbfaf7] backdrop-blur-xs">
            <Move className="size-3.5 text-[#f59e0b]" />
            <span>Geser jari di foto untuk sejajarkan kotak keramik</span>
          </div>
        </div>
      )}

      {/* Minimalist Top-Left Contextual Helper Pill in Workspace */}
      {!isCalibrating && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-2.5 sm:p-4">
          {mode === "photo" ? (
            <button
              type="button"
              onClick={() => roomActions.openPhotoCalibration()}
              className="pointer-events-auto flex h-8 items-center gap-1.5 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7]/92 px-2.5 text-[12px] font-medium text-[#18191b] active:translate-y-[1px]"
            >
              <Grid3x3 className="size-3.5 text-[#d94e28]" />
              <span>Atur Ubin ({calibration.tileSizeCm}cm)</span>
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
              onClick={() => setResetSignal((n) => n + 1)}
              className="pointer-events-auto flex h-8 items-center gap-1.5 rounded-[7px] border border-[#d8d3c8] bg-[#fbfaf7]/92 px-2.5 text-[12px] font-medium text-[#18191b] active:translate-y-[1px]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset Sudut</span>
            </button>
          )}
        </div>
      )}

      {/* Floating Apple-Measure-Style Dimension Tag directly above Selected 3D Item */}
      <div
        ref={dimBadgeRef}
        data-warn="false"
        style={{ opacity: 0, left: "50%", top: "40%" }}
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#18191b]/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap tabular-nums text-[#fbfaf7] transition-opacity duration-120 data-[warn=true]:bg-[#c2410c]"
      />

      {/* WebGL 3D Canvas */}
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

        {/* Hide furniture during Step 2 floor calibration so user sees floor tiles unobstructed! */}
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
