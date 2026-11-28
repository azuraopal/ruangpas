import type { PlacedItem, RoomConfig, ViewMode } from "./room-types";

function drawObjectCover(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
) {
  const srcRatio = srcW / Math.max(1, srcH);
  const dstRatio = dstW / Math.max(1, dstH);
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > dstRatio) {
    sw = srcH * dstRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstRatio;
    sy = (srcH - sh) / 2;
  }

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dstW, dstH);
}

export function exportStageToPng(opts: {
  stageContainer: HTMLElement | null;
  mode: ViewMode;
  room: RoomConfig;
  items: PlacedItem[];
}) {
  const { stageContainer, mode, room, items } = opts;
  if (!stageContainer) return;

  const glCanvas = stageContainer.querySelector("canvas");
  if (!glCanvas) return;

  const width = glCanvas.width || 1200;
  const height = glCanvas.height || 900;
  const footerHeight = Math.round(Math.max(58, height * 0.08));

  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = width;
  outputCanvas.height = height + footerHeight;
  const ctx = outputCanvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#eae6de";
  ctx.fillRect(0, 0, width, height);

  if (mode === "photo") {
    const videoEl = stageContainer.querySelector("video");
    const imgEl = stageContainer.querySelector("img");
    if (videoEl && videoEl.videoWidth > 0) {
      drawObjectCover(
        ctx,
        videoEl,
        videoEl.videoWidth,
        videoEl.videoHeight,
        width,
        height
      );
    } else if (imgEl && imgEl.naturalWidth > 0) {
      drawObjectCover(
        ctx,
        imgEl,
        imgEl.naturalWidth,
        imgEl.naturalHeight,
        width,
        height
      );
    }
  }

  ctx.drawImage(glCanvas, 0, 0, width, height);

  ctx.fillStyle = "#18191b";
  ctx.fillRect(0, height, width, footerHeight);

  const fontSizeTitle = Math.max(15, Math.round(footerHeight * 0.3));
  const fontSizeSub = Math.max(12, Math.round(footerHeight * 0.23));

  ctx.fillStyle = "#fbfaf7";
  ctx.font = `600 ${fontSizeTitle}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    "RuangPas",
    Math.round(footerHeight * 0.4),
    height + footerHeight / 2
  );

  const summaryText =
    items.length === 0
      ? `Ruang ${room.widthCm}×${room.depthCm} cm`
      : items
          .slice(0, 3)
          .map((item) => `${item.name} (${item.widthCm}×${item.depthCm} cm)`)
          .join("  ·  ") + (items.length > 3 ? `  +${items.length - 3}` : "");

  ctx.fillStyle = "#d8d3c8";
  ctx.font = `500 ${fontSizeSub}px ui-monospace, monospace`;
  ctx.textAlign = "right";
  ctx.fillText(
    summaryText,
    width - Math.round(footerHeight * 0.4),
    height + footerHeight / 2
  );

  const downloadLink = document.createElement("a");
  downloadLink.download = `ruangpas-${mode}-${Date.now()}.png`;
  downloadLink.href = outputCanvas.toDataURL("image/png");
  downloadLink.click();
}
