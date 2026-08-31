export const MIN_FACE_LANDMARKS = 468;

/** MediaPipe Face Landmarker indices (with iris: 478 points). */
export const LANDMARK = {
  nose: 1,
  noseTip: 4,
  forehead: 10,
  mouthUpper: 13,
  mouthLower: 14,
  mouthLeft: 61,
  mouthRight: 291,
  mouthInnerLeft: 78,
  mouthInnerRight: 308,
  chin: 152,
  leftCheek: 234,
  rightCheek: 454,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  leftEyeTop: 159,
  leftEyeBottom: 145,
  rightEyeOuter: 263,
  rightEyeInner: 362,
  rightEyeTop: 386,
  rightEyeBottom: 374,
  leftIris: 468,
  rightIris: 473,
} as const;

/**
 * FACE_OVAL ring from MediaPipe face_mesh_connections, winding order.
 * @see https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/python/solutions/face_mesh_connections.py
 */
export const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148,
  176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
] as const;

const FEATURE_CONTROLS = [
  LANDMARK.nose,
  LANDMARK.noseTip,
  LANDMARK.mouthUpper,
  LANDMARK.mouthLower,
  LANDMARK.mouthLeft,
  LANDMARK.mouthRight,
  LANDMARK.mouthInnerLeft,
  LANDMARK.mouthInnerRight,
  LANDMARK.leftEyeOuter,
  LANDMARK.leftEyeInner,
  LANDMARK.leftEyeTop,
  LANDMARK.leftEyeBottom,
  LANDMARK.rightEyeOuter,
  LANDMARK.rightEyeInner,
  LANDMARK.rightEyeTop,
  LANDMARK.rightEyeBottom,
  LANDMARK.leftIris,
  LANDMARK.rightIris,
] as const;

export const WARP_CONTROL_INDICES: readonly number[] = [
  ...new Set<number>([...FACE_OVAL, ...FEATURE_CONTROLS]),
];

export const LEFT_EYE_LID = [
  LANDMARK.leftEyeOuter,
  LANDMARK.leftEyeInner,
  LANDMARK.leftEyeTop,
  LANDMARK.leftEyeBottom,
] as const;

export const RIGHT_EYE_LID = [
  LANDMARK.rightEyeOuter,
  LANDMARK.rightEyeInner,
  LANDMARK.rightEyeTop,
  LANDMARK.rightEyeBottom,
] as const;
