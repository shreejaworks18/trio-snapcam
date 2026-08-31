import { WARP_CONTROL_INDICES } from './landmarks';
import type { FaceWarp, ImageLayout, MappedFaceGeometry, Point } from './types';

const GRID_COLS = 32;
const GRID_ROWS = 40;
const EYE_RADIUS = 0.52;
const CHEEK_RADIUS = 0.58;
const MOUTH_RADIUS = 0.48;
const FOREHEAD_RADIUS = 0.7;
const CHIN_RADIUS = 0.55;

type Control = {
  source: Point;
  dest: Point;
};

export const WARP_MESH_INDICES: number[] = (() => {
  const indices: number[] = [];
  for (let row = 0; row < GRID_ROWS - 1; row++) {
    for (let col = 0; col < GRID_COLS - 1; col++) {
      const i = row * GRID_COLS + col;
      indices.push(i, i + 1, i + GRID_COLS, i + 1, i + GRID_COLS + 1, i + GRID_COLS);
    }
  }
  return indices;
})();

function bulge(point: Point, center: Point, radius: number, strength: number): Point {
  if (strength === 1 || radius <= 0) {
    return point;
  }
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const distSq = dx * dx + dy * dy;
  const radiusSq = radius * radius;
  if (distSq >= radiusSq) {
    return point;
  }
  const falloff = (1 - distSq / radiusSq) ** 2;
  const scale = 1 + (strength - 1) * falloff;
  return { x: center.x + dx * scale, y: center.y + dy * scale };
}

function scaleAbout(point: Point, origin: Point, scaleX: number, scaleY: number): Point {
  return {
    x: origin.x + (point.x - origin.x) * scaleX,
    y: origin.y + (point.y - origin.y) * scaleY,
  };
}

export function hasFaceWarp(warp?: FaceWarp): boolean {
  if (!warp) {
    return false;
  }
  return Object.values(warp).some((value) => value != null && value !== 1);
}

export function applyFaceWarp(point: Point, mapped: MappedFaceGeometry, warp: FaceWarp): Point {
  const { landmarks, center, interEyeDistance } = mapped;
  const eyeRadius = interEyeDistance * EYE_RADIUS;
  const cheekRadius = interEyeDistance * CHEEK_RADIUS;
  const mouthRadius = interEyeDistance * MOUTH_RADIUS;
  let next = point;

  if (warp.faceX != null || warp.faceY != null) {
    next = scaleAbout(next, center, warp.faceX ?? 1, warp.faceY ?? 1);
  }

  const leftEyeScale = warp.leftEye ?? warp.eyes;
  const rightEyeScale = warp.rightEye ?? warp.eyes;
  if (leftEyeScale != null) {
    next = bulge(next, landmarks.leftEye, eyeRadius, leftEyeScale);
  }
  if (rightEyeScale != null) {
    next = bulge(next, landmarks.rightEye, eyeRadius, rightEyeScale);
  }
  if (warp.cheeks != null) {
    next = bulge(next, landmarks.leftCheek, cheekRadius, warp.cheeks);
    next = bulge(next, landmarks.rightCheek, cheekRadius, warp.cheeks);
  }
  if (warp.mouth != null) {
    next = bulge(next, landmarks.mouth, mouthRadius, warp.mouth);
  }
  if (warp.forehead != null) {
    next = bulge(next, landmarks.forehead, interEyeDistance * FOREHEAD_RADIUS, warp.forehead);
  }
  if (warp.chin != null) {
    next = bulge(next, landmarks.chin, interEyeDistance * CHIN_RADIUS, warp.chin);
  }

  return next;
}

export function warpCanvasPoint(point: Point, mapped: MappedFaceGeometry, warp?: FaceWarp): Point {
  if (!warp || !hasFaceWarp(warp)) {
    return point;
  }
  return applyFaceWarp(point, mapped, warp);
}

function layoutAnchors(layout: ImageLayout): Point[] {
  const { x, y, width, height } = layout;
  return [
    { x, y },
    { x: x + width / 2, y },
    { x: x + width, y },
    { x, y: y + height / 2 },
    { x: x + width, y: y + height / 2 },
    { x, y: y + height },
    { x: x + width / 2, y: y + height },
    { x: x + width, y: y + height },
  ];
}

function buildControls(mapped: MappedFaceGeometry, warp: FaceWarp): Control[] {
  const meshControls: Control[] = [];
  for (const index of WARP_CONTROL_INDICES) {
    const source = mapped.points[index];
    if (!source) {
      continue;
    }
    meshControls.push({ source, dest: applyFaceWarp(source, mapped, warp) });
  }
  const borders = layoutAnchors(mapped.layout).map((point) => ({ source: point, dest: point }));
  return meshControls.concat(borders);
}

/**
 * Shepard interpolation (p = 3): local like MLS, without a face-shaped clip.
 * Image-border controls stay fixed so the photo warps as one mesh.
 */
function interpolate(point: Point, controls: Control[]): Point {
  let dx = 0;
  let dy = 0;
  let weight = 0;

  for (const control of controls) {
    const sx = point.x - control.source.x;
    const sy = point.y - control.source.y;
    const distSq = sx * sx + sy * sy;
    if (distSq < 1) {
      return control.dest;
    }
    const w = 1 / (distSq * Math.sqrt(distSq));
    dx += (control.dest.x - control.source.x) * w;
    dy += (control.dest.y - control.source.y) * w;
    weight += w;
  }

  if (weight === 0) {
    return point;
  }
  return { x: point.x + dx / weight, y: point.y + dy / weight };
}

export function buildWarpTextures(layout: ImageLayout): Point[] {
  const { x, y, width, height } = layout;
  const textures: Point[] = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    const v = row / (GRID_ROWS - 1);
    for (let col = 0; col < GRID_COLS; col++) {
      const u = col / (GRID_COLS - 1);
      textures.push({ x: x + width * u, y: y + height * v });
    }
  }
  return textures;
}

export function buildWarpVertices(
  textures: Point[],
  mapped: MappedFaceGeometry,
  warp: FaceWarp
): Point[] {
  const controls = buildControls(mapped, warp);
  return textures.map((point) => interpolate(point, controls));
}
