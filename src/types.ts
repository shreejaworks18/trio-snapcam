export type FilterKind = 'color' | 'overlay' | 'composite';

export type LandmarkAnchor =
  | 'leftEye'
  | 'rightEye'
  | 'nose'
  | 'mouth'
  | 'leftCheek'
  | 'rightCheek'
  | 'forehead'
  | 'chin';

export type FilterGagKind = 'clownNose' | 'mustache' | 'googlyEyes' | 'unibrow';

export type FilterGag = {
  kind: FilterGagKind;
  scale?: number;
  derp?: boolean;
};

export type FilterOverlay = {
  asset: number;
  anchor: LandmarkAnchor;
  scale: number;
  offsetX?: number;
  offsetY?: number;
  rotationFromHead?: boolean;
};

export type FaceWarp = {
  eyes?: number;
  leftEye?: number;
  rightEye?: number;
  cheeks?: number;
  mouth?: number;
  faceX?: number;
  faceY?: number;
  forehead?: number;
  chin?: number;
};

export type FaceFilter = {
  id: string;
  label: string;
  thumbnail: number;
  kind: FilterKind;
  matrix?: number[];
  blur?: number;
  overlays?: FilterOverlay[];
  gags?: FilterGag[];
  warp?: FaceWarp;
};

export type Point = {
  x: number;
  y: number;
};

export type FaceMesh = {
  landmarks: Point[];
};

export type SessionPhoto = {
  uri: string;
  width: number;
  height: number;
  mesh: FaceMesh;
};

export type ImageLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
};

export type MappedLandmarks = Record<LandmarkAnchor, Point>;

export type MappedFaceGeometry = {
  layout: ImageLayout;
  points: Point[];
  landmarks: MappedLandmarks;
  center: Point;
  interEyeDistance: number;
  rotationZ: number;
};
