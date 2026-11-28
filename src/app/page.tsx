"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { exportStageToPng } from "@/lib/export-composite";
import { generateSampleRoomPhotoDataUrl } from "@/lib/room-presets";
import { roomActions, useRoomStore } from "@/lib/room-store";
import { DirectionalRouteTransition } from "@/components/transitions/RouteTransition";
import { AppHeader } from "@/components/ui/AppHeader";
import { WelcomeStartScreen } from "@/components/ui/WelcomeStartScreen";
import {
  CalibrationBottomBar,
  WorkspaceBottomBar,
} from "@/components/ui/WorkspaceBottomBar";

const RoomStageCanvas = dynamic(
  () =>
    import("@/components/three/RoomStageCanvas").then(
      (mod) => mod.RoomStageCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#eae6de] text-[13px] font-medium text-[#5c5b57]">
        Menyiapkan kamera & perabot 3D...
      </div>
    ),
  }
);

export default function RuangPasWorkspacePage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { step, mode, room, items } = useRoomStore();

  useEffect(() => {
    const sampleUrl = generateSampleRoomPhotoDataUrl("kos-cerah");
    roomActions.hydrateFromStorage(sampleUrl);
  }, []);

  const handleExport = () => {
    exportStageToPng({
      stageContainer: stageRef.current,
      mode,
      room,
      items,
    });
  };

  if (step === "welcome") {
    return (
      <DirectionalRouteTransition>
        <WelcomeStartScreen />
      </DirectionalRouteTransition>
    );
  }

  return (
    <DirectionalRouteTransition>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#f4f2ed]">
        <AppHeader onExportPng={handleExport} />

        <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Spacious ~72-75% Mobile Stage so thumb dragging is effortless */}
          <section
            aria-label="Layar kamar dan perabot 3D"
            className="relative min-h-0 flex-1"
          >
            <RoomStageCanvas stageRef={stageRef} />
          </section>

          {step === "calibrate-photo" ? (
            <CalibrationBottomBar />
          ) : (
            <WorkspaceBottomBar />
          )}
        </main>
      </div>
    </DirectionalRouteTransition>
  );
}
