import { FILTER_THUMBNAILS, OVERLAY_ASSETS } from './assets';
import type { FaceFilter } from './types';

const SUNGLASSES_OVERLAY = {
  asset: OVERLAY_ASSETS.sunglasses,
  anchor: 'nose' as const,
  scale: 2.35,
  offsetY: -0.08,
  rotationFromHead: true,
};

export const ORIGINAL_FILTER: FaceFilter = {
  id: 'original',
  label: 'Original',
  thumbnail: require('./assets/snapcam-icon.png'),
  kind: 'color',
};

export const FACE_FILTERS: FaceFilter[] = [
  {
    id: 'squish',
    label: 'Squish',
    thumbnail: FILTER_THUMBNAILS.squish,
    kind: 'overlay',
    warp: { faceY: 0.55, faceX: 1.42, cheeks: 1.35, eyes: 1.2 },
  },
  {
    id: 'googly',
    label: 'Googly',
    thumbnail: FILTER_THUMBNAILS.googly,
    kind: 'overlay',
    warp: { eyes: 2.45, forehead: 1.2 },
  },
  {
    id: 'puff',
    label: 'Puff',
    thumbnail: FILTER_THUMBNAILS.puff,
    kind: 'overlay',
    warp: { cheeks: 2.05, mouth: 0.72, eyes: 0.88, chin: 1.25 },
  },
  {
    id: 'alien',
    label: 'Alien',
    thumbnail: FILTER_THUMBNAILS.alien,
    kind: 'composite',
    matrix: [
      0.42, 0.18, 0.08, 0, -0.04, 0.12, 1.28, 0.1, 0, 0.08, 0.08, 0.22, 0.62, 0, 0.02, 0, 0, 0, 1,
      0,
    ],
    warp: { eyes: 2.15, forehead: 1.55, faceY: 1.22, faceX: 0.88, chin: 0.7, mouth: 0.82 },
  },
  {
    id: 'boiled',
    label: 'Boiled',
    thumbnail: FILTER_THUMBNAILS.boiled,
    kind: 'composite',
    matrix: [
      1.38, 0.12, 0.04, 0, 0.12, 0.18, 0.62, 0.04, 0, 0, 0.08, 0.02, 0.48, 0, -0.04, 0, 0, 0, 1, 0,
    ],
    warp: { cheeks: 1.85, eyes: 0.8, mouth: 1.28, faceY: 0.9 },
  },
  {
    id: 'clown',
    label: 'Clown',
    thumbnail: FILTER_THUMBNAILS.clown,
    kind: 'composite',
    matrix: [
      1.12, 0.08, 0.04, 0, 0.06, 0.08, 0.92, 0.04, 0, 0.02, 0.04, 0.02, 0.88, 0, 0.02, 0, 0, 0, 1,
      0,
    ],
    warp: { cheeks: 1.65, mouth: 1.45, eyes: 1.2 },
    gags: [{ kind: 'clownNose', scale: 1.05 }],
  },
  {
    id: 'derp',
    label: 'Derp',
    thumbnail: FILTER_THUMBNAILS.derp,
    kind: 'overlay',
    warp: { leftEye: 2.35, rightEye: 1.35, mouth: 1.4, faceY: 0.9, cheeks: 1.2 },
    gags: [
      { kind: 'unibrow', scale: 1.15 },
      { kind: 'mustache', scale: 0.92 },
    ],
  },
  {
    id: 'stache',
    label: 'Stache',
    thumbnail: FILTER_THUMBNAILS.stache,
    kind: 'overlay',
    gags: [{ kind: 'mustache', scale: 1.12 }],
  },
  {
    id: 'sizzle',
    label: 'Sizzle',
    thumbnail: FILTER_THUMBNAILS.sizzle,
    kind: 'color',
    matrix: [1.18, 0.1, 0, 0, 0.08, 0.08, 1.06, 0, 0, 0.04, 0, 0.02, 0.72, 0, -0.04, 0, 0, 0, 1, 0],
  },
  {
    id: 'heatwave',
    label: 'Heatwave',
    thumbnail: FILTER_THUMBNAILS.heatwave,
    kind: 'color',
    matrix: [1.28, 0.16, 0, 0, 0.06, 0.12, 0.84, 0, 0, 0, 0, 0, 0.52, 0, -0.06, 0, 0, 0, 1, 0],
    blur: 1.6,
  },
  {
    id: 'neon',
    label: 'Neon',
    thumbnail: FILTER_THUMBNAILS.neon,
    kind: 'composite',
    matrix: [
      1.32, 0.04, 0.12, 0, 0.02, 0.06, 1.18, 0.14, 0, 0.03, 0.1, 0.08, 1.42, 0, 0.08, 0, 0, 0, 1, 0,
    ],
    overlays: [SUNGLASSES_OVERLAY],
  },
  {
    id: 'char',
    label: 'Char',
    thumbnail: FILTER_THUMBNAILS.char,
    kind: 'color',
    matrix: [1.55, 0, 0, 0, -0.22, 0, 1.48, 0, 0, -0.2, 0, 0, 1.38, 0, -0.18, 0, 0, 0, 1, 0],
  },
  {
    id: 'glaze',
    label: 'Glaze',
    thumbnail: FILTER_THUMBNAILS.glaze,
    kind: 'color',
    matrix: [
      0.92, 0.06, 0.06, 0, 0.1, 0.06, 0.96, 0.05, 0, 0.1, 0.04, 0.04, 1.06, 0, 0.12, 0, 0, 0, 1, 0,
    ],
    blur: 2.4,
  },
  {
    id: 'shades',
    label: 'Shades',
    thumbnail: FILTER_THUMBNAILS.shades,
    kind: 'overlay',
    overlays: [SUNGLASSES_OVERLAY],
  },
];

export const SNAPCAM_FILTERS: FaceFilter[] = [ORIGINAL_FILTER, ...FACE_FILTERS];

export function getFaceFilter(id: string): FaceFilter {
  if (id === ORIGINAL_FILTER.id) {
    return ORIGINAL_FILTER;
  }
  return FACE_FILTERS.find((filter) => filter.id === id) ?? FACE_FILTERS[0];
}
