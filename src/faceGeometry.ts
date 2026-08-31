import { LANDMARK, LEFT_EYE_LID, MIN_FACE_LANDMARKS, RIGHT_EYE_LID } from './landmarks';
import type {
  FaceMesh,
  ImageLayout,
  LandmarkAnchor,
  MappedFaceGeometry,
  MappedLandmarks,
  Point,
} from './types';

export function containImage(
  photoW: number,
  photoH: number,
  canvasW: number,
  canvasH: number
): ImageLayout {
  const scale = Math.min(canvasW / photoW, canvasH / photoH);
  const width = photoW * scale;
  const height = photoH * scale;
  return {
    x: (canvasW - width) / 2,
    y: (canvasH - height) / 2,
    width,
    height,
    scale,
  };
}

function at(points: Point[], index: number): Point {
  const point = points[index];
  if (!point) {
    throw new Error('Face mesh is incomplete');
  }
  return point;
}

function centroid(points: Point[], indices: readonly number[]): Point {
  const usable = indices.filter((index) => index < points.length);
  const source = usable.length > 0 ? usable : [0];
  return {
    x: source.reduce((sum, index) => sum + points[index].x, 0) / source.length,
    y: source.reduce((sum, index) => sum + points[index].y, 0) / source.length,
  };
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function mapFaceGeometry(mesh: FaceMesh, layout: ImageLayout): MappedFaceGeometry {
  if (mesh.landmarks.length < MIN_FACE_LANDMARKS) {
    throw new Error('Face mesh is incomplete');
  }

  const points = mesh.landmarks.map((landmark) => ({
    x: layout.x + landmark.x * layout.width,
    y: layout.y + landmark.y * layout.height,
  }));

  const leftEye =
    points.length > LANDMARK.leftIris
      ? at(points, LANDMARK.leftIris)
      : centroid(points, LEFT_EYE_LID);
  const rightEye =
    points.length > LANDMARK.rightIris
      ? at(points, LANDMARK.rightIris)
      : centroid(points, RIGHT_EYE_LID);

  const landmarks: MappedLandmarks = {
    leftEye,
    rightEye,
    nose: at(points, LANDMARK.nose),
    mouth: midpoint(at(points, LANDMARK.mouthUpper), at(points, LANDMARK.mouthLower)),
    leftCheek: at(points, LANDMARK.leftCheek),
    rightCheek: at(points, LANDMARK.rightCheek),
    forehead: at(points, LANDMARK.forehead),
    chin: at(points, LANDMARK.chin),
  };

  return {
    layout,
    points,
    landmarks,
    center: midpoint(landmarks.forehead, landmarks.chin),
    interEyeDistance: Math.max(distance(leftEye, rightEye), 1),
    rotationZ: Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x),
  };
}

export function overlayAnchorPoint(landmarks: MappedLandmarks, anchor: LandmarkAnchor): Point {
  return landmarks[anchor];
}
