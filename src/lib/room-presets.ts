export type SamplePhotoId = "kos-cerah" | "sudut-kerja";

export function generateSampleRoomPhotoDataUrl(id: SamplePhotoId): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const isWarmKos = id === "kos-cerah";
  const horizonY = 435;
  const cornerX = isWarmKos ? 560 : 680;

  // 1. Left & Right Walls with subtle architectural daylight gradient
  const leftWallGrad = ctx.createLinearGradient(0, 0, cornerX, horizonY);
  leftWallGrad.addColorStop(0, isWarmKos ? "#ebe5da" : "#e3e5e8");
  leftWallGrad.addColorStop(1, isWarmKos ? "#ded6c8" : "#d1d5db");
  ctx.fillStyle = leftWallGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cornerX, 0);
  ctx.lineTo(cornerX, horizonY);
  ctx.lineTo(0, horizonY + 115);
  ctx.closePath();
  ctx.fill();

  const rightWallGrad = ctx.createLinearGradient(cornerX, 0, 1280, horizonY);
  rightWallGrad.addColorStop(0, isWarmKos ? "#e5dfd3" : "#dadde2");
  rightWallGrad.addColorStop(1, isWarmKos ? "#f3efe6" : "#eceef1");
  ctx.fillStyle = rightWallGrad;
  ctx.beginPath();
  ctx.moveTo(cornerX, 0);
  ctx.lineTo(1280, 0);
  ctx.lineTo(1280, horizonY + 135);
  ctx.lineTo(cornerX, horizonY);
  ctx.closePath();
  ctx.fill();

  // Vertical corner crease line
  ctx.strokeStyle = "rgba(60, 56, 50, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cornerX, 0);
  ctx.lineTo(cornerX, horizonY);
  ctx.stroke();

  // Soft window daylight patch on right wall
  ctx.save();
  ctx.fillStyle = "rgba(255, 252, 240, 0.38)";
  ctx.beginPath();
  ctx.moveTo(cornerX + 160, 60);
  ctx.lineTo(cornerX + 460, 95);
  ctx.lineTo(cornerX + 490, 330);
  ctx.lineTo(cornerX + 175, 290);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Floor Plane (Ceramic Tiles or Warm Wood/Stone)
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, 960);
  floorGrad.addColorStop(0, isWarmKos ? "#dfdcd4" : "#c8b398");
  floorGrad.addColorStop(1, isWarmKos ? "#eceae3" : "#d7c3a8");
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 115);
  ctx.lineTo(cornerX, horizonY);
  ctx.lineTo(1280, horizonY + 135);
  ctx.lineTo(1280, 960);
  ctx.lineTo(0, 960);
  ctx.closePath();
  ctx.fill();

  // Perspective tile grout lines to demonstrate ceramic calibration
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 115);
  ctx.lineTo(cornerX, horizonY);
  ctx.lineTo(1280, horizonY + 135);
  ctx.lineTo(1280, 960);
  ctx.lineTo(0, 960);
  ctx.closePath();
  ctx.clip();

  ctx.strokeStyle = isWarmKos
    ? "rgba(85, 82, 75, 0.18)"
    : "rgba(75, 55, 35, 0.16)";
  ctx.lineWidth = 1.5;

  // Fan rays from two-point perspective vanishing points
  const vpLeftX = -980;
  const vpRightX = 2240;
  const vpY = horizonY - 90;

  for (let i = -8; i <= 18; i++) {
    ctx.beginPath();
    ctx.moveTo(vpLeftX, vpY);
    ctx.lineTo(cornerX + i * 115, 980);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(vpRightX, vpY);
    ctx.lineTo(cornerX - i * 115, 980);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Baseboard plinth (skirting) along both walls
  ctx.strokeStyle = isWarmKos ? "#cfc8b8" : "#bfc4cc";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 111);
  ctx.lineTo(cornerX, horizonY - 3);
  ctx.lineTo(1280, horizonY + 131);
  ctx.stroke();

  // 4. Wall power socket detail for realistic scale cue
  const sockX = cornerX + 210;
  const sockY = horizonY - 22;
  ctx.fillStyle = "#f7f6f2";
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(sockX, sockY, 26, 26);
  ctx.strokeRect(sockX, sockY, 26, 26);
  ctx.fillStyle = "#444";
  ctx.beginPath();
  ctx.arc(sockX + 9, sockY + 13, 2, 0, Math.PI * 2);
  ctx.arc(sockX + 17, sockY + 13, 2, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toDataURL("image/jpeg", 0.88);
}
