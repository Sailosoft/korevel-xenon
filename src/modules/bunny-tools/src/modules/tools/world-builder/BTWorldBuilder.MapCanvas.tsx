"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { btExportFilename } from "../../../btFunctions.export";
import type { BTWorldMap } from "./BTWorldBuilder.Prompt";

const FALLBACK_COLORS = [
  "#b7c98f",
  "#e3c58d",
  "#9fc3cf",
  "#c9a6c9",
  "#d9a090",
  "#a8c7a0",
  "#d8d0a0",
  "#b9b0d1",
];

export interface BTWorldMapCanvasProps {
  map: BTWorldMap;
  worldName?: string;
}

export function BTWorldMapCanvas({ map, worldName }: BTWorldMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = map.width || 1000;
    const height = map.height || 700;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = "#f3ead7";
    ctx.fillRect(0, 0, width, height);

    // Light grid for orientation.
    ctx.strokeStyle = "rgba(122, 101, 71, 0.12)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const sx = (x: number) => (x / 1000) * width;
    const sy = (y: number) => (y / 1000) * height;

    map.regions.forEach((region, index) => {
      if (region.polygon.length < 3) return;
      const color = region.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
      ctx.beginPath();
      region.polygon.forEach((point, pointIndex) => {
        const px = sx(point.x);
        const py = sy(point.y);
        if (pointIndex === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#5a4630";
      ctx.lineWidth = 2;
      ctx.stroke();

      const cx =
        region.polygon.reduce((sum, point) => sum + point.x, 0) /
        region.polygon.length;
      const cy =
        region.polygon.reduce((sum, point) => sum + point.y, 0) /
        region.polygon.length;
      ctx.font = "bold 18px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#2a2118";
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 3;
      ctx.strokeText(region.name, sx(cx), sy(cy));
      ctx.fillText(region.name, sx(cx), sy(cy));
    });

    map.markers.forEach((marker) => {
      const px = sx(marker.x);
      const py = sy(marker.y);
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#7c2d12";
      ctx.fill();
      ctx.strokeStyle = "#fff7ed";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "13px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 3;
      ctx.strokeText(marker.label, px + 10, py);
      ctx.fillStyle = "#2a2118";
      ctx.fillText(marker.label, px + 10, py);
    });

    setReady(true);
  }, [map]);

  if (map.regions.length === 0 && map.markers.length === 0) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-[#ece2d0] p-6 text-sm text-[#8a7960]">
        No map data was returned. Regenerate to get map regions and labels.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-[#8a7960]">
          {map.regions.length} region(s) · {map.markers.length} marker(s)
        </span>
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            canvas.toBlob((blob) => {
              if (!blob) return;
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = btExportFilename(
                worldName || "world-map",
                "json",
              ).replace(/\.json$/, ".png");
              anchor.click();
              URL.revokeObjectURL(url);
            }, "image/png");
          }}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" /> PNG
        </button>
      </div>
      <div className="overflow-auto rounded-xl border border-[#ece2d0] bg-[#f3ead7]">
        <canvas
          ref={canvasRef}
          className="h-auto w-full"
          style={{ maxWidth: 1000 }}
          aria-label={`Map of ${worldName || "world"}`}
        />
      </div>
    </div>
  );
}

export default BTWorldMapCanvas;
