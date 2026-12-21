import type { BTWorldMapPoint } from "./BTWorldBuilder.Prompt";

export interface BTRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BTLabelCandidate<T> {
  rect: BTRect;
  payload: T;
}

export interface BTLabelItem<T> {
  id: string;
  candidates: BTLabelCandidate<T>[];
}

export interface BTPlacedLabel<T> {
  id: string;
  candidate: BTLabelCandidate<T>;
}

export interface BTLabelPlan<T> {
  placed: BTPlacedLabel<T>[];
  skipped: string[];
}

export interface BTPlanLabelsOptions {
  padding?: number;
  bounds?: BTRect;
}

export type BTTextMeasure = (text: string) => number;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function btHashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function btCreateRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function btPolygonArea(points: BTWorldMapPoint[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    sum += current.x * next.y - next.x * current.y;
  }
  return Math.abs(sum) / 2;
}

export function btPolygonBounds(points: BTWorldMapPoint[]): BTRect & {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  centerX: number;
  centerY: number;
} {
  if (points.length === 0) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0,
      centerX: 0,
      centerY: 0,
    };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
    minX,
    minY,
    maxX,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function btIsPointInPolygon(
  x: number,
  y: number,
  points: BTWorldMapPoint[],
): boolean {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index++) {
    const current = points[index];
    const prior = points[previous];
    const intersects =
      current.y > y !== prior.y > y &&
      x <
        ((prior.x - current.x) * (y - current.y)) /
          (prior.y - current.y || Number.EPSILON) +
          current.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function btDistanceToSegment(
  x: number,
  y: number,
  start: BTWorldMapPoint,
  end: BTWorldMapPoint,
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(x - start.x, y - start.y);
  const t = clamp(((x - start.x) * dx + (y - start.y) * dy) / lengthSquared, 0, 1);
  return Math.hypot(x - (start.x + t * dx), y - (start.y + t * dy));
}

export function btDistanceToPolygonEdge(
  x: number,
  y: number,
  points: BTWorldMapPoint[],
): number {
  if (points.length === 0) return 0;
  let minimum = Infinity;
  for (let index = 0; index < points.length; index++) {
    const distance = btDistanceToSegment(
      x,
      y,
      points[index],
      points[(index + 1) % points.length],
    );
    if (distance < minimum) minimum = distance;
  }
  return minimum;
}

function removeTinySteps(
  points: BTWorldMapPoint[],
  minimumDistance: number,
): BTWorldMapPoint[] {
  const cleaned: BTWorldMapPoint[] = [];
  for (const point of points) {
    const last = cleaned[cleaned.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= minimumDistance) {
      cleaned.push({ x: point.x, y: point.y });
    }
  }
  while (
    cleaned.length > 1 &&
    Math.hypot(
      cleaned[0].x - cleaned[cleaned.length - 1].x,
      cleaned[0].y - cleaned[cleaned.length - 1].y,
    ) < minimumDistance
  ) {
    cleaned.pop();
  }
  return cleaned;
}

function chaikinClosed(points: BTWorldMapPoint[]): BTWorldMapPoint[] {
  const next: BTWorldMapPoint[] = [];
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const following = points[(index + 1) % points.length];
    next.push({
      x: current.x + (following.x - current.x) * 0.25,
      y: current.y + (following.y - current.y) * 0.25,
    });
    next.push({
      x: current.x + (following.x - current.x) * 0.75,
      y: current.y + (following.y - current.y) * 0.75,
    });
  }
  return next;
}

export function btOrganicPolygon(
  source: BTWorldMapPoint[],
  seedText: string,
): BTWorldMapPoint[] {
  const cleaned = removeTinySteps(source, 3);
  if (cleaned.length < 3) return source.map((point) => ({ ...point }));
  let shaped = cleaned;
  const iterations = shaped.length < 12 ? 2 : 1;
  for (let step = 0; step < iterations; step++) shaped = chaikinClosed(shaped);

  const bounds = btPolygonBounds(shaped);
  const amplitude = clamp(Math.min(bounds.width, bounds.height) * 0.032, 1.5, 10);
  const rng = btCreateRng(btHashSeed(seedText));
  const phase = rng() * Math.PI * 2;
  const pointCount = shaped.length;
  return shaped.map((point, index) => {
    const previous = shaped[(index - 1 + pointCount) % pointCount];
    const following = shaped[(index + 1) % pointCount];
    const tangentX = following.x - previous.x;
    const tangentY = following.y - previous.y;
    const tangentLength = Math.hypot(tangentX, tangentY) || 1;
    const normalX = -tangentY / tangentLength;
    const normalY = tangentX / tangentLength;
    const wave =
      Math.sin((index / pointCount) * Math.PI * 6 + phase) * 0.45 +
      (rng() * 2 - 1) * 0.55;
    const offset = wave * amplitude;
    return {
      x: clamp(point.x + normalX * offset, 0, 1000),
      y: clamp(point.y + normalY * offset, 0, 1000),
    };
  });
}

export function btInteriorLabelAnchors(
  polygon: BTWorldMapPoint[],
  maxAnchors = 12,
): BTWorldMapPoint[] {
  if (polygon.length < 3) {
    const bounds = btPolygonBounds(polygon);
    return [{ x: bounds.centerX, y: bounds.centerY }];
  }
  const bounds = btPolygonBounds(polygon);
  if (bounds.width === 0 || bounds.height === 0) {
    return [{ x: bounds.centerX, y: bounds.centerY }];
  }
  const columns = clamp(Math.round(bounds.width / 26), 8, 18);
  const rows = clamp(Math.round(bounds.height / 22), 8, 14);
  const samples: Array<BTWorldMapPoint & { distance: number }> = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = bounds.minX + ((column + 0.5) / columns) * bounds.width;
      const y = bounds.minY + ((row + 0.5) / rows) * bounds.height;
      if (!btIsPointInPolygon(x, y, polygon)) continue;
      samples.push({ x, y, distance: btDistanceToPolygonEdge(x, y, polygon) });
    }
  }
  samples.sort((left, right) => right.distance - left.distance);
  const anchors: BTWorldMapPoint[] = [];
  for (const sample of samples) {
    const tooClose = anchors.some(
      (anchor) => Math.hypot(anchor.x - sample.x, anchor.y - sample.y) < 16,
    );
    if (!tooClose) anchors.push({ x: sample.x, y: sample.y });
    if (anchors.length >= maxAnchors) break;
  }
  if (anchors.length === 0) {
    anchors.push({ x: bounds.centerX, y: bounds.centerY });
  }
  return anchors;
}

export function btEllipsizeText(
  text: string,
  maxWidth: number,
  measure: BTTextMeasure,
): string {
  if (text.length === 0 || maxWidth <= 0) return "";
  if (measure(text) <= maxWidth) return text;
  const ellipsis = "…";
  if (measure(ellipsis) > maxWidth) return "";
  let low = 0;
  let high = text.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const candidate = `${text.slice(0, middle).trimEnd()}${ellipsis}`;
    if (measure(candidate) <= maxWidth) low = middle;
    else high = middle - 1;
  }
  const trimmed = text.slice(0, low).trimEnd();
  return trimmed ? `${trimmed}${ellipsis}` : ellipsis;
}

export function btWrapText(
  text: string,
  maxWidth: number,
  measure: BTTextMeasure,
  maxLines = 2,
): string[] {
  const normalized = text.trim();
  if (!normalized) return [];
  if (maxLines <= 1 || measure(normalized) <= maxWidth) {
    return [maxLines <= 1 ? btEllipsizeText(normalized, maxWidth, measure) : normalized];
  }
  const words = normalized.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  let index = 0;

  while (index < words.length) {
    const word = words[index];
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      index++;
      continue;
    }
    if (current) {
      if (lines.length === maxLines - 1) {
        const remaining = words.slice(index).join(" ");
        lines.push(btEllipsizeText(remaining, maxWidth, measure));
        return lines;
      }
      lines.push(current);
      current = "";
      continue;
    }
    if (lines.length === maxLines - 1) {
      lines.push(btEllipsizeText(words.slice(index).join(" "), maxWidth, measure));
      return lines;
    }
    lines.push(btEllipsizeText(word, maxWidth, measure));
    index++;
  }

  if (current) {
    if (lines.length < maxLines) lines.push(current);
    else lines[lines.length - 1] = btEllipsizeText(
      `${lines[lines.length - 1]} ${current}`,
      maxWidth,
      measure,
    );
  }
  return lines;
}

export function btRectsOverlap(
  first: BTRect,
  second: BTRect,
  padding = 0,
): boolean {
  return (
    first.x < second.x + second.width + padding &&
    first.x + first.width + padding > second.x &&
    first.y < second.y + second.height + padding &&
    first.y + first.height + padding > second.y
  );
}

export function btRectInsideBounds(rect: BTRect, bounds: BTRect): boolean {
  return (
    rect.x >= bounds.x &&
    rect.y >= bounds.y &&
    rect.x + rect.width <= bounds.x + bounds.width &&
    rect.y + rect.height <= bounds.y + bounds.height
  );
}

export function btPlanLabels<T>(
  items: BTLabelItem<T>[],
  obstacles: BTRect[],
  options: BTPlanLabelsOptions = {},
): BTLabelPlan<T> {
  const padding = options.padding ?? 4;
  const bounds = options.bounds;
  const occupied = obstacles.map((rect) => ({ ...rect }));
  const placed: BTPlacedLabel<T>[] = [];
  const skipped: string[] = [];

  for (const item of items) {
    let chosen: BTLabelCandidate<T> | null = null;
    for (const candidate of item.candidates) {
      if (bounds && !btRectInsideBounds(candidate.rect, bounds)) continue;
      const collides = occupied.some((rect) =>
        btRectsOverlap(candidate.rect, rect, padding),
      );
      if (collides) continue;
      chosen = candidate;
      break;
    }
    if (chosen) {
      placed.push({ id: item.id, candidate: chosen });
      occupied.push({ ...chosen.rect });
    } else {
      skipped.push(item.id);
    }
  }

  return { placed, skipped };
}

export interface BTLandmass {
  main: BTWorldMapPoint[];
  islands: BTWorldMapPoint[][];
}

export interface BTInteriorSample extends BTWorldMapPoint {
  distance: number;
}

export type BTMapWarp = (point: BTWorldMapPoint) => BTWorldMapPoint;

export function btPolygonCentroid(points: BTWorldMapPoint[]): BTWorldMapPoint {
  if (points.length < 3) {
    const bounds = btPolygonBounds(points);
    return { x: bounds.centerX, y: bounds.centerY };
  }
  let crossSum = 0;
  let xSum = 0;
  let ySum = 0;
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const following = points[(index + 1) % points.length];
    const cross = current.x * following.y - following.x * current.y;
    crossSum += cross;
    xSum += (current.x + following.x) * cross;
    ySum += (current.y + following.y) * cross;
  }
  if (Math.abs(crossSum) < 1e-6) {
    const bounds = btPolygonBounds(points);
    return { x: bounds.centerX, y: bounds.centerY };
  }
  return { x: xSum / (3 * crossSum), y: ySum / (3 * crossSum) };
}

function angleDelta(first: number, second: number): number {
  let delta = first - second;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

function createCircularNoise(
  rng: () => number,
  count: number,
  amplitude: number,
): (t: number) => number {
  const controlPoints = Math.max(2, count);
  const values = Array.from(
    { length: controlPoints },
    () => rng() * 2 - 1,
  );
  return (t: number) => {
    const wrapped = ((t % 1) + 1) % 1;
    const position = wrapped * controlPoints;
    const index = Math.floor(position);
    const fraction = position - index;
    const first = values[index % controlPoints];
    const second = values[(index + 1) % controlPoints];
    return (first + (second - first) * fraction) * amplitude;
  };
}

export function btGenerateLandmass(
  seedText: string,
  width: number,
  height: number,
): BTLandmass {
  const rng = btCreateRng(btHashSeed(`${seedText}:landmass`));
  const centerX = width * (0.5 + (rng() * 2 - 1) * 0.02);
  const centerY = height * (0.5 + (rng() * 2 - 1) * 0.025);
  const radiusX = width * (0.34 + rng() * 0.02);
  const radiusY = height * (0.33 + rng() * 0.015);
  const noiseLayers = [
    { count: 4, amplitude: 0.085 },
    { count: 7, amplitude: 0.06 },
    { count: 12, amplitude: 0.04 },
    { count: 19, amplitude: 0.026 },
    { count: 31, amplitude: 0.015 },
    { count: 49, amplitude: 0.008 },
  ].map((layer) => createCircularNoise(rng, layer.count, layer.amplitude));
  const bumps = [
    {
      angle: rng() * Math.PI * 2,
      width: 0.14 + rng() * 0.09,
      amplitude: 0.09 + rng() * 0.05,
    },
    {
      angle: rng() * Math.PI * 2,
      width: 0.1 + rng() * 0.07,
      amplitude: 0.06 + rng() * 0.04,
    },
    {
      angle: rng() * Math.PI * 2,
      width: 0.1 + rng() * 0.07,
      amplitude: -(0.08 + rng() * 0.05),
    },
    {
      angle: rng() * Math.PI * 2,
      width: 0.08 + rng() * 0.06,
      amplitude: -(0.05 + rng() * 0.04),
    },
  ];
  const steps = 192;
  const main: BTWorldMapPoint[] = [];
  for (let index = 0; index < steps; index++) {
    const t = index / steps;
    const angle = t * Math.PI * 2;
    let radial = 1;
    for (const layer of noiseLayers) radial += layer(t);
    for (const bump of bumps) {
      const delta = angleDelta(angle, bump.angle);
      radial += bump.amplitude * Math.exp(-(delta * delta) / (2 * bump.width * bump.width));
    }
    radial = clamp(radial, 0.68, 1.28);
    main.push({
      x: clamp(centerX + Math.cos(angle) * radiusX * radial, 22, width - 22),
      y: clamp(centerY + Math.sin(angle) * radiusY * radial, 22, height - 22),
    });
  }

  const islandCandidates: Array<[number, number]> = [
    [0.08, 0.13],
    [0.92, 0.14],
    [0.09, 0.88],
    [0.91, 0.87],
    [0.5, 0.07],
    [0.5, 0.93],
    [0.045, 0.5],
    [0.955, 0.5],
  ];
  for (let index = islandCandidates.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const temporary = islandCandidates[index];
    islandCandidates[index] = islandCandidates[swapIndex];
    islandCandidates[swapIndex] = temporary;
  }
  const islands: BTWorldMapPoint[][] = [];
  for (const [normalizedX, normalizedY] of islandCandidates) {
    if (islands.length >= 3) break;
    const islandRadiusX = Math.max(16, Math.min(width, height) * (0.022 + rng() * 0.022));
    const islandRadiusY = islandRadiusX * (0.55 + rng() * 0.25);
    const cx = normalizedX * width;
    const cy = normalizedY * height;
    const clearance = islandRadiusX * 1.5 + 14;
    if (
      cx - clearance < 22 ||
      cx + clearance > width - 22 ||
      cy - clearance < 22 ||
      cy + clearance > height - 22
    ) {
      continue;
    }
    if (
      btIsPointInPolygon(cx, cy, main) ||
      btDistanceToPolygonEdge(cx, cy, main) < clearance
    ) {
      continue;
    }
    const islandNoiseLayers = [
      { count: 3, amplitude: 0.1 },
      { count: 5, amplitude: 0.065 },
      { count: 9, amplitude: 0.035 },
      { count: 15, amplitude: 0.018 },
    ].map((layer) => createCircularNoise(rng, layer.count, layer.amplitude));
    const island: BTWorldMapPoint[] = [];
    const islandSteps = 40;
    for (let step = 0; step < islandSteps; step++) {
      const t = step / islandSteps;
      const angle = t * Math.PI * 2;
      let radial = 1;
      for (const layer of islandNoiseLayers) radial += layer(t);
      radial = clamp(radial, 0.7, 1.3);
      island.push({
        x: clamp(cx + Math.cos(angle) * islandRadiusX * radial, 22, width - 22),
        y: clamp(cy + Math.sin(angle) * islandRadiusY * radial, 22, height - 22),
      });
    }
    islands.push(island);
  }
  return { main, islands };
}

export function btBuildRegionSeeds(
  centroids: BTWorldMapPoint[],
  landPolygon: BTWorldMapPoint[],
  width: number,
  height: number,
  seedText: string,
): BTWorldMapPoint[] {
  const count = centroids.length;
  if (count === 0) return [];
  const landBounds = btPolygonBounds(landPolygon);
  if (landBounds.width <= 0 || landBounds.height <= 0) {
    return centroids.map((point) => ({ x: point.x, y: point.y }));
  }
  const centerX = landBounds.centerX;
  const centerY = landBounds.centerY;
  const extentX = landBounds.width * 0.31;
  const extentY = landBounds.height * 0.31;
  const hintBounds = btPolygonBounds(centroids);
  const hasSpreadX = hintBounds.width > Math.max(48, width * 0.08);
  const hasSpreadY = hintBounds.height > Math.max(36, height * 0.08);
  const columns = Math.max(
    1,
    Math.ceil(Math.sqrt(count * (width / Math.max(1, height)))),
  );
  const rows = Math.max(1, Math.ceil(count / columns));
  const rng = btCreateRng(btHashSeed(`${seedText}:seeds`));
  const seeds: BTWorldMapPoint[] = [];

  for (let index = 0; index < count; index++) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const rowCount = row === rows - 1 ? count - row * columns : columns;
    const fallbackX = (column + 0.5) / Math.max(1, rowCount);
    const fallbackY = (row + 0.5) / rows;
    const hintX = hasSpreadX
      ? clamp((centroids[index].x - hintBounds.minX) / Math.max(1, hintBounds.width), 0, 1)
      : fallbackX;
    const hintY = hasSpreadY
      ? clamp((centroids[index].y - hintBounds.minY) / Math.max(1, hintBounds.height), 0, 1)
      : fallbackY;
    const normalizedX = hasSpreadX ? hintX * 0.6 + fallbackX * 0.4 : fallbackX;
    const normalizedY = hasSpreadY ? hintY * 0.6 + fallbackY * 0.4 : fallbackY;
    const squareX = normalizedX * 2 - 1;
    const squareY = normalizedY * 2 - 1;
    const diskX = squareX * Math.sqrt(Math.max(0, 1 - (squareY * squareY) / 2));
    const diskY = squareY * Math.sqrt(Math.max(0, 1 - (squareX * squareX) / 2));
    let x = centerX + diskX * extentX + (rng() * 2 - 1) * extentX * 0.05;
    let y = centerY + diskY * extentY + (rng() * 2 - 1) * extentY * 0.05;
    for (let pull = 0; pull < 4 && !btIsPointInPolygon(x, y, landPolygon); pull++) {
      x = centerX + (x - centerX) * 0.82;
      y = centerY + (y - centerY) * 0.82;
    }
    let dedupeAttempt = 0;
    while (
      dedupeAttempt < 6 &&
      seeds.some((seed) => Math.hypot(seed.x - x, seed.y - y) < 16)
    ) {
      dedupeAttempt++;
      const push = 16 + dedupeAttempt * 7;
      const angle = index * 2.399963 + dedupeAttempt * 1.7;
      const candidateX = clamp(x + Math.cos(angle) * push, 12, width - 12);
      const candidateY = clamp(y + Math.sin(angle) * push * 0.7, 12, height - 12);
      if (btIsPointInPolygon(candidateX, candidateY, landPolygon)) {
        x = candidateX;
        y = candidateY;
      } else {
        x = centerX + (x - centerX) * 0.9;
        y = centerY + (y - centerY) * 0.9;
      }
    }
    seeds.push({ x, y });
  }
  return seeds;
}

function clipPolygonHalfPlane(
  points: BTWorldMapPoint[],
  anchorX: number,
  anchorY: number,
  normalX: number,
  normalY: number,
): BTWorldMapPoint[] {
  if (points.length === 0) return [];
  const result: BTWorldMapPoint[] = [];
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const previous = points[(index - 1 + points.length) % points.length];
    const currentDistance = (current.x - anchorX) * normalX + (current.y - anchorY) * normalY;
    const previousDistance = (previous.x - anchorX) * normalX + (previous.y - anchorY) * normalY;
    const currentInside = currentDistance <= 1e-9;
    const previousInside = previousDistance <= 1e-9;
    if (currentInside) {
      if (!previousInside) {
        const ratio = previousDistance / (previousDistance - currentDistance);
        result.push({
          x: previous.x + (current.x - previous.x) * ratio,
          y: previous.y + (current.y - previous.y) * ratio,
        });
      }
      result.push({ x: current.x, y: current.y });
    } else if (previousInside) {
      const ratio = previousDistance / (previousDistance - currentDistance);
      result.push({
        x: previous.x + (current.x - previous.x) * ratio,
        y: previous.y + (current.y - previous.y) * ratio,
      });
    }
  }
  return result;
}

export function btVoronoiCells(
  seeds: BTWorldMapPoint[],
  bounds: BTRect,
): BTWorldMapPoint[][] {
  const rectangle: BTWorldMapPoint[] = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ];
  return seeds.map((seed, seedIndex) => {
    let cell = rectangle.map((point) => ({ ...point }));
    for (let otherIndex = 0; otherIndex < seeds.length; otherIndex++) {
      if (otherIndex === seedIndex) continue;
      const other = seeds[otherIndex];
      const normalX = other.x - seed.x;
      const normalY = other.y - seed.y;
      if (normalX === 0 && normalY === 0) continue;
      const anchorX = (seed.x + other.x) / 2;
      const anchorY = (seed.y + other.y) / 2;
      cell = clipPolygonHalfPlane(cell, anchorX, anchorY, normalX, normalY);
      if (cell.length < 3) break;
    }
    return cell;
  });
}

function subdividePolygonEdges(
  points: BTWorldMapPoint[],
  spacing: number,
): BTWorldMapPoint[] {
  if (points.length < 3) return points.map((point) => ({ ...point }));
  const result: BTWorldMapPoint[] = [];
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    result.push({ x: start.x, y: start.y });
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    if (distance <= spacing) continue;
    const segments = Math.ceil(distance / spacing);
    const forward =
      start.x < end.x || (start.x === end.x && start.y <= end.y);
    for (let step = 1; step < segments; step++) {
      const t = forward ? step / segments : 1 - step / segments;
      result.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      });
    }
  }
  return result;
}

export function btCreateMapWarp(
  width: number,
  height: number,
  seedText: string,
): BTMapWarp {
  const rng = btCreateRng(btHashSeed(`${seedText}:warp`));
  const phase1 = rng() * Math.PI * 2;
  const phase2 = rng() * Math.PI * 2;
  const phase3 = rng() * Math.PI * 2;
  const phase4 = rng() * Math.PI * 2;
  const phase5 = rng() * Math.PI * 2;
  const phase6 = rng() * Math.PI * 2;
  const phase7 = rng() * Math.PI * 2;
  const phase8 = rng() * Math.PI * 2;
  return (point) => {
    const normalizedX = width > 0 ? point.x / width : 0;
    const normalizedY = height > 0 ? point.y / height : 0;
    const offsetX =
      width *
      (0.015 * Math.sin(normalizedY * 4.7 + phase1) +
        0.01 * Math.sin((normalizedX + normalizedY) * 8.3 + phase2) +
        0.006 * Math.sin((normalizedX - normalizedY) * 16.9 + phase3) +
        0.003 * Math.sin((normalizedX + normalizedY * 2.1) * 31 + phase7));
    const offsetY =
      height *
      (0.021 * Math.sin(normalizedX * 5.1 + phase4) +
        0.013 * Math.sin((normalizedX - normalizedY) * 9.1 + phase5) +
        0.007 * Math.sin((normalizedX + normalizedY) * 18.3 + phase6) +
        0.0035 * Math.sin((normalizedX * 2.3 - normalizedY) * 29 + phase8));
    return {
      x: point.x + offsetX,
      y: point.y + offsetY,
    };
  };
}

export function btWarpPolygon(
  points: BTWorldMapPoint[],
  warp: BTMapWarp,
  spacing = 16,
): BTWorldMapPoint[] {
  return subdividePolygonEdges(points, spacing).map(warp);
}

export function btRegionInteriorSamples(
  cellPolygon: BTWorldMapPoint[],
  landPolygon: BTWorldMapPoint[],
  minDistance = 4,
): BTInteriorSample[] {
  if (cellPolygon.length < 3 || landPolygon.length < 3) return [];
  const bounds = btPolygonBounds(landPolygon);
  if (bounds.width <= 0 || bounds.height <= 0) return [];
  const step = clamp(Math.min(bounds.width, bounds.height) / 22, 14, 30);
  const columns = Math.max(1, Math.ceil(bounds.width / step));
  const rows = Math.max(1, Math.ceil(bounds.height / step));
  const samples: BTInteriorSample[] = [];
  for (let row = 0; row < rows; row++) {
    const y = bounds.minY + ((row + 0.5) / rows) * bounds.height;
    for (let column = 0; column < columns; column++) {
      const x = bounds.minX + ((column + 0.5) / columns) * bounds.width;
      if (!btIsPointInPolygon(x, y, cellPolygon)) continue;
      if (!btIsPointInPolygon(x, y, landPolygon)) continue;
      const distance = Math.min(
        btDistanceToPolygonEdge(x, y, cellPolygon),
        btDistanceToPolygonEdge(x, y, landPolygon),
      );
      if (distance < minDistance) continue;
      samples.push({ x, y, distance });
    }
  }
  samples.sort((left, right) => right.distance - left.distance);
  return samples;
}

export function btPickRegionAnchors(
  samples: BTInteriorSample[],
  maxAnchors = 12,
  minSeparation = 18,
): BTWorldMapPoint[] {
  const anchors: BTWorldMapPoint[] = [];
  for (const sample of samples) {
    const tooClose = anchors.some(
      (anchor) => Math.hypot(anchor.x - sample.x, anchor.y - sample.y) < minSeparation,
    );
    if (tooClose) continue;
    anchors.push({ x: sample.x, y: sample.y });
    if (anchors.length >= maxAnchors) break;
  }
  return anchors;
}

export function btPickMarkerPositions(
  samples: BTInteriorSample[],
  count: number,
  fallback: BTWorldMapPoint,
  avoidRects: BTRect[] = [],
): BTWorldMapPoint[] {
  if (count <= 0) return [];
  if (samples.length === 0) {
    return Array.from({ length: count }, (_, index) => {
      const angle = index * 2.399963;
      const radius = index === 0 ? 0 : 10 + index * 4;
      return {
        x: fallback.x + Math.cos(angle) * radius,
        y: fallback.y + Math.sin(angle) * radius * 0.75,
      };
    });
  }
  const avoidPenalty = (x: number, y: number): number =>
    avoidRects.some(
      (rect) =>
        x >= rect.x - 10 &&
        x <= rect.x + rect.width + 10 &&
        y >= rect.y - 8 &&
        y <= rect.y + rect.height + 8,
    )
      ? 1e7
      : 0;
  const chosen: BTWorldMapPoint[] = [];
  while (chosen.length < count) {
    let best: BTInteriorSample | null = null;
    let bestScore = -Infinity;
    for (const sample of samples) {
      const alreadyChosen = chosen.some(
        (picked) => Math.hypot(sample.x - picked.x, sample.y - picked.y) < 0.5,
      );
      if (alreadyChosen) continue;
      let minimumDistance = 180;
      if (chosen.length > 0) {
        minimumDistance = Infinity;
        for (const picked of chosen) {
          const distance = Math.hypot(sample.x - picked.x, sample.y - picked.y);
          if (distance < minimumDistance) minimumDistance = distance;
        }
        minimumDistance = Math.min(minimumDistance, 180);
      }
      const score =
        minimumDistance +
        sample.distance * 0.4 -
        avoidPenalty(sample.x, sample.y);
      if (score > bestScore) {
        bestScore = score;
        best = sample;
      }
    }
    if (!best) break;
    chosen.push({ x: best.x, y: best.y });
  }
  while (chosen.length < count) {
    const base = chosen[chosen.length - 1] ?? fallback;
    const angle = chosen.length * 2.399963;
    chosen.push({
      x: base.x + Math.cos(angle) * 12,
      y: base.y + Math.sin(angle) * 9,
    });
  }
  return chosen;
}
