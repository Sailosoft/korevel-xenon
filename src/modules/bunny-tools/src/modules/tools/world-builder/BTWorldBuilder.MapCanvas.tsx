"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { btExportFilename } from "../../../btFunctions.export";
import type {
  BTWorldMap,
  BTWorldMapMarker,
  BTWorldMapPoint,
  BTWorldMapRegion,
  BTWorldRegion,
} from "./BTWorldBuilder.Prompt";
import {
  btBuildRegionSeeds,
  btCreateMapWarp,
  btCreateRng,
  btEllipsizeText,
  btGenerateLandmass,
  btHashSeed,
  btIsPointInPolygon,
  btPickMarkerPositions,
  btPickRegionAnchors,
  btPlanLabels,
  btPolygonArea,
  btPolygonBounds,
  btPolygonCentroid,
  btRegionInteriorSamples,
  btVoronoiCells,
  btWarpPolygon,
  btWrapText,
  type BTInteriorSample,
  type BTLabelCandidate,
  type BTLabelItem,
  type BTLandmass,
  type BTRect,
} from "./BTWorldBuilder.MapLayout";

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

const TAU = Math.PI * 2;
const LABEL_MARGIN = 22;

export interface BTWorldMapCanvasProps {
  map: BTWorldMap;
  worldName?: string;
  regions?: BTWorldRegion[];
}

interface DrawRegion {
  region: BTWorldMapRegion;
  polygon: BTWorldMapPoint[];
  color: string;
  area: number;
  samples: BTInteriorSample[];
  labelAnchors: BTWorldMapPoint[];
  fallbackPoint: BTWorldMapPoint;
}

interface DrawnMarker {
  marker: BTWorldMapMarker;
  x: number;
  y: number;
}

type LabelPayload =
  | {
      type: "region";
      lines: string[];
      fontSize: number;
      lineHeight: number;
    }
  | {
      type: "marker";
      text: string;
      fontSize: number;
      lineHeight: number;
    };

function traceSmoothClosed(ctx: CanvasRenderingContext2D, points: BTWorldMapPoint[]) {
  const count = points.length;
  if (count < 3) return;
  const last = points[count - 1];
  const first = points[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let index = 0; index < count; index++) {
    const current = points[index];
    const following = points[(index + 1) % count];
    ctx.quadraticCurveTo(
      current.x,
      current.y,
      (current.x + following.x) / 2,
      (current.y + following.y) / 2,
    );
  }
  ctx.closePath();
}

function traceSmoothOpen(ctx: CanvasRenderingContext2D, points: BTWorldMapPoint[]) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
    return;
  }
  for (let index = 1; index < points.length - 1; index++) {
    const current = points[index];
    const following = points[index + 1];
    ctx.quadraticCurveTo(
      current.x,
      current.y,
      (current.x + following.x) / 2,
      (current.y + following.y) / 2,
    );
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

function drawSea(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#e9efe5");
  gradient.addColorStop(0.55, "#dbe7e2");
  gradient.addColorStop(1, "#c9dcda");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.strokeStyle = "rgba(74, 111, 112, 0.15)";
  ctx.lineWidth = 1;
  const rowGap = 34;
  const step = 44;
  const rows = Math.ceil(height / rowGap) + 1;
  for (let row = 0; row < rows; row++) {
    const baseline = row * rowGap + 18;
    const amplitude = row % 2 === 0 ? 3.5 : -3.5;
    ctx.beginPath();
    ctx.moveTo(-step, baseline);
    for (let x = -step; x < width + step; x += step) {
      const half = x + step / 2;
      const direction = Math.floor((x + step) / step) % 2 === 0 ? 1 : -1;
      ctx.quadraticCurveTo(
        half,
        baseline + amplitude * direction,
        x + step,
        baseline,
      );
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(72, 58, 42, 0.6)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, width - 20, height - 20);
  ctx.strokeStyle = "rgba(72, 58, 42, 0.28)";
  ctx.lineWidth = 1;
  ctx.strokeRect(15, 15, width - 30, height - 30);
  ctx.restore();
}

function drawIsland(
  ctx: CanvasRenderingContext2D,
  polygon: BTWorldMapPoint[],
  fill: string,
) {
  if (polygon.length < 3) return;
  traceSmoothClosed(ctx, polygon);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  traceSmoothClosed(ctx, polygon);
  ctx.clip();
  traceSmoothClosed(ctx, polygon);
  ctx.strokeStyle = "rgba(255, 250, 238, 0.32)";
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.restore();
  traceSmoothClosed(ctx, polygon);
  ctx.strokeStyle = "rgba(72, 61, 46, 0.86)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLandAndRegions(
  ctx: CanvasRenderingContext2D,
  land: BTLandmass,
  regions: DrawRegion[],
) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  traceSmoothClosed(ctx, land.main);
  ctx.fillStyle = "#e6dfc8";
  ctx.fill();

  ctx.save();
  traceSmoothClosed(ctx, land.main);
  ctx.clip();
  for (const item of regions) {
    if (item.polygon.length < 3) continue;
    traceSmoothClosed(ctx, item.polygon);
    ctx.fillStyle = item.color;
    ctx.globalAlpha = 0.96;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const item of regions) {
    if (item.polygon.length < 3) continue;
    traceSmoothClosed(ctx, item.polygon);
    ctx.strokeStyle = "rgba(78, 67, 51, 0.68)";
    ctx.lineWidth = 1.9;
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  traceSmoothClosed(ctx, land.main);
  ctx.clip();
  traceSmoothClosed(ctx, land.main);
  ctx.strokeStyle = "rgba(255, 250, 238, 0.3)";
  ctx.lineWidth = 24;
  ctx.stroke();
  ctx.restore();

  land.islands.forEach((island, index) => {
    drawIsland(ctx, island, index % 2 === 0 ? "#d7d8b5" : "#cdd6b8");
  });

  traceSmoothClosed(ctx, land.main);
  ctx.strokeStyle = "rgba(72, 61, 46, 0.9)";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

interface PolylineSample {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

function samplePolyline(
  points: BTWorldMapPoint[],
  spacing: number,
): PolylineSample[] {
  if (points.length < 2) return [];
  let total = 0;
  for (let index = 0; index < points.length - 1; index++) {
    total += Math.hypot(
      points[index + 1].x - points[index].x,
      points[index + 1].y - points[index].y,
    );
  }
  if (total <= 0) return [];
  const step = Math.max(4, Math.min(spacing, total / 2));
  const samples: PolylineSample[] = [];
  let nextDistance = step / 2;
  let walked = 0;
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index];
    const end = points[index + 1];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
    if (segmentLength <= 0) continue;
    const tangentX = (end.x - start.x) / segmentLength;
    const tangentY = (end.y - start.y) / segmentLength;
    while (nextDistance <= walked + segmentLength) {
      const t = (nextDistance - walked) / segmentLength;
      samples.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
        nx: -tangentY,
        ny: tangentX,
      });
      nextDistance += step;
    }
    walked += segmentLength;
  }
  return samples;
}

function drawMountainChain(
  ctx: CanvasRenderingContext2D,
  points: BTWorldMapPoint[],
  seedText: string,
) {
  const samples = samplePolyline(points, 15);
  const rng = btCreateRng(btHashSeed(seedText));
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  samples.forEach((sample, index) => {
    const size = 7 + rng() * 3.2;
    const baseY = sample.y + (rng() * 2 - 1) * 2.2;
    const baseHalf = size * 0.72;
    const apexX = sample.x + (rng() * 2 - 1) * 1.6;
    const apexY = baseY - size;

    ctx.beginPath();
    ctx.moveTo(sample.x - baseHalf, baseY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(sample.x + baseHalf, baseY);
    ctx.closePath();
    ctx.fillStyle =
      index % 2 === 0 ? "rgba(235, 225, 207, 0.92)" : "rgba(215, 204, 186, 0.88)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(sample.x + baseHalf, baseY);
    ctx.lineTo(apexX + baseHalf * 0.32, baseY);
    ctx.closePath();
    ctx.fillStyle = "rgba(84, 68, 52, 0.2)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sample.x - baseHalf, baseY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(sample.x + baseHalf, baseY);
    ctx.strokeStyle = "rgba(78, 62, 46, 0.82)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
  });
  ctx.restore();
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  points: BTWorldMapPoint[],
  seedText: string,
) {
  const samples = samplePolyline(points, 12);
  const rng = btCreateRng(btHashSeed(seedText));
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(93, 77, 54, 0.62)";
  ctx.lineWidth = 1.15;
  for (const sample of samples) {
    const size = 4 + rng() * 2;
    const x = sample.x + (rng() * 2 - 1) * 1.5;
    const y = sample.y + (rng() * 2 - 1) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x - size * 1.3, y + size * 0.3);
    ctx.quadraticCurveTo(x, y - size * 1.15, x + size * 1.3, y + size * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawForest(
  ctx: CanvasRenderingContext2D,
  points: BTWorldMapPoint[],
  seedText: string,
) {
  const samples = samplePolyline(points, 12);
  const rng = btCreateRng(btHashSeed(seedText));
  ctx.save();
  ctx.lineCap = "round";
  for (const sample of samples) {
    const scatter = (rng() * 2 - 1) * 15;
    const along = (rng() * 2 - 1) * 5;
    const x = sample.x + sample.nx * scatter + sample.nx * along;
    const y = sample.y + sample.ny * scatter + sample.ny * along;
    const size = 3 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.9);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fillStyle = "rgba(85, 119, 77, 0.72)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + size * 0.85);
    ctx.strokeStyle = "rgba(82, 64, 42, 0.7)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRiver(ctx: CanvasRenderingContext2D, points: BTWorldMapPoint[]) {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  traceSmoothOpen(ctx, points);
  ctx.strokeStyle = "rgba(231, 245, 244, 0.55)";
  ctx.lineWidth = 7;
  ctx.stroke();
  traceSmoothOpen(ctx, points);
  ctx.strokeStyle = "#4f8ea2";
  ctx.lineWidth = 3.2;
  ctx.stroke();
  traceSmoothOpen(ctx, points);
  ctx.strokeStyle = "rgba(211, 238, 243, 0.72)";
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.restore();
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  marker: BTWorldMapMarker,
  x: number,
  y: number,
) {
  const kind = marker.kind.trim().toLowerCase();
  const radius =
    kind === "city" || kind === "capital" || kind === "port" ? 6.2 : 5.4;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = "#7c2d12";
  ctx.fill();
  ctx.strokeStyle = "#fff7ed";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (kind === "capital") {
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, TAU);
    ctx.fillStyle = "#fef3c7";
    ctx.fill();
  }
}

function buildRegionCandidates(
  ctx: CanvasRenderingContext2D,
  name: string,
  pixelPolygon: BTWorldMapPoint[],
  anchors: BTWorldMapPoint[],
): BTLabelCandidate<LabelPayload>[] {
  const bounds = btPolygonBounds(pixelPolygon);
  const maxWidth = Math.max(84, Math.min(bounds.width * 0.78, 220));
  const candidates: BTLabelCandidate<LabelPayload>[] = [];
  const seen = new Set<string>();

  for (const fontSize of [18, 16, 14, 12]) {
    ctx.font = `bold ${fontSize}px Georgia, serif`;
    const measure = (text: string) => ctx.measureText(text).width;
    const lines = btWrapText(name, maxWidth, measure, 2);
    if (lines.length === 0) continue;
    const key = `${fontSize}:${lines.join("|")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lineHeight = Math.round(fontSize * 1.14);
    const width = Math.max(...lines.map((line) => measure(line))) + 2;
    const height = lines.length * lineHeight;
    for (const anchor of anchors) {
      candidates.push({
        rect: {
          x: anchor.x - width / 2,
          y: anchor.y - height / 2,
          width,
          height,
        },
        payload: { type: "region", lines, fontSize, lineHeight },
      });
    }
  }
  return candidates;
}

function buildMarkerCandidates(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
): BTLabelCandidate<LabelPayload>[] {
  const candidates: BTLabelCandidate<LabelPayload>[] = [];
  const seen = new Set<string>();
  for (const fontSize of [13, 11]) {
    ctx.font = `${fontSize}px system-ui, sans-serif`;
    const measure = (text: string) => ctx.measureText(text).width;
    const text = btEllipsizeText(
      label,
      fontSize === 13 ? 170 : 140,
      measure,
    );
    if (!text) continue;
    const key = `${fontSize}:${text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lineHeight = Math.round(fontSize * 1.2);
    const width = measure(text) + 2;
    const height = lineHeight;
    const rects: BTRect[] = [
      { x: x + 14, y: y - height / 2, width, height },
      { x: x - 14 - width, y: y - height / 2, width, height },
      { x: x - width / 2, y: y - 14 - height, width, height },
      { x: x - width / 2, y: y + 14, width, height },
      { x: x + 13, y: y - 13 - height, width, height },
      { x: x + 13, y: y + 13, width, height },
      { x: x - 13 - width, y: y - 13 - height, width, height },
      { x: x - 13 - width, y: y + 13, width, height },
    ];
    for (const rect of rects) {
      candidates.push({
        rect,
        payload: { type: "marker", text, fontSize, lineHeight },
      });
    }
  }
  return candidates;
}

function drawPlacedLabels(
  ctx: CanvasRenderingContext2D,
  placed: Array<{ id: string; candidate: BTLabelCandidate<LabelPayload> }>,
) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const { candidate } of placed) {
    const payload = candidate.payload;
    const centerX = candidate.rect.x + candidate.rect.width / 2;
    if (payload.type === "region") {
      ctx.font = `bold ${payload.fontSize}px Georgia, serif`;
      const totalHeight = payload.lines.length * payload.lineHeight;
      const startY =
        candidate.rect.y +
        candidate.rect.height / 2 -
        totalHeight / 2 +
        payload.lineHeight / 2;
      payload.lines.forEach((line, index) => {
        const lineY = startY + index * payload.lineHeight;
        ctx.strokeStyle = "rgba(255, 250, 240, 0.88)";
        ctx.lineWidth = 4;
        ctx.strokeText(line, centerX, lineY);
        ctx.fillStyle = "#2a2118";
        ctx.fillText(line, centerX, lineY);
      });
      continue;
    }
    ctx.font = `${payload.fontSize}px system-ui, sans-serif`;
    const centerY = candidate.rect.y + candidate.rect.height / 2;
    ctx.strokeStyle = "rgba(255, 250, 240, 0.9)";
    ctx.lineWidth = 3.5;
    ctx.strokeText(payload.text, centerX, centerY);
    ctx.fillStyle = "#2a2118";
    ctx.fillText(payload.text, centerX, centerY);
  }
  ctx.restore();
}

export function BTWorldMapCanvas({
  map,
  worldName,
  regions: loreRegions,
}: BTWorldMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [shownMarkerCount, setShownMarkerCount] = useState(map.markers.length);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = map.width || 1000;
    const height = map.height || 700;
    canvas.width = width;
    canvas.height = height;

    const sx = (x: number) => (x / 1000) * width;
    const sy = (y: number) => (y / 1000) * height;
    const toPixel = (point: BTWorldMapPoint): BTWorldMapPoint => ({
      x: sx(point.x),
      y: sy(point.y),
    });

    drawSea(ctx, width, height);

    const sourceRegions = map.regions.filter((region) => region.polygon.length >= 3);
    const mapSeed = `${worldName || "Atlas"}:${sourceRegions
      .map((region, index) => `${region.id || region.name || index}`)
      .join("|")}`;
    let land: BTLandmass | null = null;
    let drawRegions: DrawRegion[] = [];
    let drawMarkers: DrawnMarker[] = [];
    let regionCandidatesByIndex: BTLabelCandidate<LabelPayload>[][] = [];

    if (sourceRegions.length > 0) {
      land = btGenerateLandmass(`${mapSeed}:land`, width, height);
      const sourcePixelPolygons = sourceRegions.map((region) =>
        region.polygon.map(toPixel),
      );
      const centroids = sourcePixelPolygons.map((polygon) =>
        btPolygonCentroid(polygon),
      );
      const seeds = btBuildRegionSeeds(
        centroids,
        land.main,
        width,
        height,
        mapSeed,
      );
      const warp = btCreateMapWarp(width, height, `${mapSeed}:warp`);
      const cells = btVoronoiCells(seeds, {
        x: -96,
        y: -96,
        width: width + 192,
        height: height + 192,
      });
      drawRegions = sourceRegions.map((region, index) => {
        const polygon = cells[index] ? btWarpPolygon(cells[index], warp, 8) : [];
        const samples = btRegionInteriorSamples(polygon, land!.main);
        let labelAnchors = btPickRegionAnchors(samples, 12, 18);
        if (labelAnchors.length === 0) {
          labelAnchors = [
            { x: seeds[index].x, y: seeds[index].y },
          ];
        }
        return {
          region,
          polygon,
          color: region.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length],
          area: polygon.length >= 3 ? btPolygonArea(polygon) : 0,
          samples,
          labelAnchors,
          fallbackPoint: { x: seeds[index].x, y: seeds[index].y },
        };
      });
      regionCandidatesByIndex = drawRegions.map((item) =>
        item.region.name.trim().length > 0 && item.polygon.length >= 3
          ? buildRegionCandidates(
              ctx,
              item.region.name.trim(),
              item.polygon,
              item.labelAnchors,
            )
          : [],
      );

      drawLandAndRegions(ctx, land, drawRegions);

      const regionIndexById = new Map<string, number>();
      drawRegions.forEach((item, index) => {
        const key = item.region.id.trim().toLowerCase();
        if (key && !regionIndexById.has(key)) regionIndexById.set(key, index);
      });
      const markerLists: BTWorldMapMarker[][] = drawRegions.map(() => []);
      for (const marker of map.markers) {
        let target = -1;
        if (marker.regionId) {
          const byId = regionIndexById.get(marker.regionId.trim().toLowerCase());
          if (byId !== undefined) target = byId;
        }
        if (target < 0) {
          const markerX = sx(marker.x);
          const markerY = sy(marker.y);
          target = sourcePixelPolygons.findIndex(
            (polygon) =>
              polygon.length >= 3 &&
              btIsPointInPolygon(markerX, markerY, polygon),
          );
        }
        if (target < 0) {
          const markerX = sx(marker.x);
          const markerY = sy(marker.y);
          let nearestDistance = Infinity;
          seeds.forEach((seed, seedIndex) => {
            const distance = Math.hypot(seed.x - markerX, seed.y - markerY);
            if (distance < nearestDistance) {
              nearestDistance = distance;
              target = seedIndex;
            }
          });
        }
        if (target >= 0 && target < markerLists.length) {
          markerLists[target].push(marker);
        }
      }

      const loreList = loreRegions ?? [];
      drawRegions.forEach((item, index) => {
        if (markerLists[index].length > 0) return;
        const nameKey = item.region.name.trim().toLowerCase();
        const lore =
          loreList.find((region) => region.name.trim().toLowerCase() === nameKey) ??
          loreList[index];
        const locations = (lore?.locations ?? [])
          .map((location) => location.trim())
          .filter(Boolean);
        const labels =
          locations.length > 0
            ? locations.slice(0, 2)
            : [item.region.name.trim() || `Place ${index + 1}`];
        labels.forEach((label, labelIndex) => {
          markerLists[index].push({
            id: `region-place-${index}-${labelIndex}`,
            label,
            kind: "town",
            x: 0,
            y: 0,
            regionId: item.region.id,
          });
        });
      });

      drawRegions.forEach((item, index) => {
        const list = markerLists[index];
        if (list.length === 0) return;
        const preferredLabel = regionCandidatesByIndex[index]?.[0]?.rect;
        const positions = btPickMarkerPositions(
          item.samples,
          list.length,
          item.fallbackPoint,
          preferredLabel ? [preferredLabel] : [],
        );
        list.forEach((marker, markerIndex) => {
          const point = positions[markerIndex] ?? item.fallbackPoint;
          drawMarkers.push({ marker, x: point.x, y: point.y });
        });
      });
    } else {
      drawMarkers = map.markers.map((marker) => ({
        marker,
        x: sx(marker.x),
        y: sy(marker.y),
      }));
    }

    const features = map.features ?? [];
    if (features.length > 0) {
      ctx.save();
      ctx.lineJoin = "round";
      if (land) {
        traceSmoothClosed(ctx, land.main);
        ctx.clip();
      }
      for (const feature of features) {
        if (!feature || feature.points.length < 2) continue;
        const pixelPoints = feature.points.map(toPixel);
        const seedText = `${worldName || ""}:${feature.id || feature.kind}:${feature.points
          .map((point) => `${point.x},${point.y}`)
          .join(";")}`;
        const kind = feature.kind.trim().toLowerCase();
        if (kind === "river") drawRiver(ctx, pixelPoints);
        else if (kind === "forest") drawForest(ctx, pixelPoints, seedText);
        else if (kind === "hills") drawHills(ctx, pixelPoints, seedText);
        else drawMountainChain(ctx, pixelPoints, seedText);
      }
      ctx.restore();
    }

    for (const item of drawMarkers) {
      drawMarker(ctx, item.marker, item.x, item.y);
    }

    const labelItems: BTLabelItem<LabelPayload>[] = [];
    drawRegions
      .map((item, index) => ({ item, index }))
      .filter(
        ({ item }) =>
          item.region.name.trim().length > 0 && item.polygon.length >= 3,
      )
      .sort((left, right) => right.item.area - left.item.area)
      .forEach(({ index: regionIndex }, labelIndex) => {
        labelItems.push({
          id: `region-label-${labelIndex}`,
          candidates: regionCandidatesByIndex[regionIndex] ?? [],
        });
      });
    drawMarkers.forEach((item, index) => {
      const label = item.marker.label.trim();
      if (!label) return;
      labelItems.push({
        id: `marker-label-${index}`,
        candidates: buildMarkerCandidates(ctx, label, item.x, item.y),
      });
    });

    const obstacles: BTRect[] = drawMarkers.map((item) => ({
      x: item.x - 8,
      y: item.y - 8,
      width: 16,
      height: 16,
    }));
    const plan = btPlanLabels(labelItems, obstacles, {
      padding: 4,
      bounds: {
        x: LABEL_MARGIN,
        y: LABEL_MARGIN,
        width: Math.max(0, width - LABEL_MARGIN * 2),
        height: Math.max(0, height - LABEL_MARGIN * 2),
      },
    });
    drawPlacedLabels(ctx, plan.placed);

    drawFrame(ctx, width, height);
    setShownMarkerCount(drawMarkers.length);
    setReady(true);
  }, [loreRegions, map, worldName]);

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
          {map.regions.length} region(s) · {shownMarkerCount} marker(s)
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
