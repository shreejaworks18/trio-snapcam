import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';
import { detectFaceMesh as detectNativeFaceMesh, isFaceLandmarkerAvailable } from 'face-landmarker';
import { MIN_FACE_LANDMARKS } from './landmarks';
import type { FaceMesh, Point } from './types';

const RENDER_MAX_EDGE = 2048;

export { isFaceLandmarkerAvailable };

export type PreparedPhoto = {
  uri: string;
  width: number;
  height: number;
};

export async function prepareSessionPhoto(
  uri: string,
  width: number,
  height: number
): Promise<PreparedPhoto> {
  const longest = Math.max(width, height);
  const knownSize = Number.isFinite(longest) && longest > 0;
  const actions =
    !knownSize || longest > RENDER_MAX_EDGE
      ? [
          {
            resize:
              knownSize && height > width
                ? { height: RENDER_MAX_EDGE }
                : { width: RENDER_MAX_EDGE },
          },
        ]
      : [];

  try {
    const result = await manipulateAsync(uri, actions, {
      compress: 0.92,
      format: SaveFormat.JPEG,
    });
    return {
      uri: result.uri,
      width: result.width,
      height: result.height,
    };
  } catch {
    return { uri, width, height };
  }
}

function unpackXy(xy: unknown): Point[] {
  if (!Array.isArray(xy) || xy.length < MIN_FACE_LANDMARKS * 2) {
    return [];
  }
  const points: Point[] = [];
  for (let i = 0; i + 1 < xy.length; i += 2) {
    const x = xy[i];
    const y = xy[i + 1];
    if (typeof x !== 'number' || typeof y !== 'number') {
      return [];
    }
    points.push({ x, y });
  }
  return points;
}

export async function detectFaceMesh(uri: string): Promise<FaceMesh | null> {
  const result = await detectNativeFaceMesh(uri);
  const landmarks = unpackXy(result?.xy);
  if (landmarks.length < MIN_FACE_LANDMARKS) {
    return null;
  }
  return { landmarks };
}
