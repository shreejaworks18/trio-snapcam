import { Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import type { FilterGag, MappedFaceGeometry, Point } from './types';

const MUSTACHE_COLOR = '#2a160c';
const NOSE_COLOR = '#ff2d4d';
const BROW_COLOR = '#1a120c';
const PUPIL_COLOR = '#14141c';

function mustachePath(origin: Point, width: number, height: number) {
  const path = Skia.Path.Make();
  const { x: cx, y: cy } = origin;
  path.moveTo(cx, cy);
  path.cubicTo(
    cx - width * 0.22,
    cy - height * 1.05,
    cx - width * 0.72,
    cy - height * 0.35,
    cx - width,
    cy + height * 0.18
  );
  path.cubicTo(
    cx - width * 0.62,
    cy + height * 1.05,
    cx - width * 0.16,
    cy + height * 0.55,
    cx,
    cy + height * 0.12
  );
  path.cubicTo(
    cx + width * 0.16,
    cy + height * 0.55,
    cx + width * 0.62,
    cy + height * 1.05,
    cx + width,
    cy + height * 0.18
  );
  path.cubicTo(
    cx + width * 0.72,
    cy - height * 0.35,
    cx + width * 0.22,
    cy - height * 1.05,
    cx,
    cy
  );
  path.close();
  return path;
}

function unibrowPath(left: Point, right: Point, thickness: number) {
  const path = Skia.Path.Make();
  const lift = thickness * 1.8;
  const midX = (left.x + right.x) / 2;
  const midY = (left.y + right.y) / 2 - thickness * 0.35;
  path.moveTo(left.x, left.y);
  path.quadTo(midX, midY - lift * 0.15, right.x, right.y);
  path.quadTo(midX, midY + thickness, left.x, left.y);
  path.close();
  return path;
}

function GooglyEye({
  center,
  radius,
  pupilX,
  pupilY,
}: {
  center: Point;
  radius: number;
  pupilX: number;
  pupilY: number;
}) {
  return (
    <Group>
      <Circle cx={center.x} cy={center.y} r={radius} color='white' />
      <Circle
        cx={center.x}
        cy={center.y}
        r={radius}
        color='rgba(20, 20, 30, 0.22)'
        style='stroke'
        strokeWidth={Math.max(2, radius * 0.08)}
      />
      <Circle cx={center.x + pupilX} cy={center.y + pupilY} r={radius * 0.42} color={PUPIL_COLOR} />
      <Circle
        cx={center.x + pupilX - radius * 0.12}
        cy={center.y + pupilY - radius * 0.14}
        r={radius * 0.12}
        color='white'
      />
    </Group>
  );
}

function GagLayer({
  gag,
  mapped,
  warpPoint,
}: {
  gag: FilterGag;
  mapped: MappedFaceGeometry;
  warpPoint: (point: Point) => Point;
}) {
  const scale = gag.scale ?? 1;
  const eyeRadius = mapped.interEyeDistance * 0.36 * scale;
  const leftEye = warpPoint(mapped.landmarks.leftEye);
  const rightEye = warpPoint(mapped.landmarks.rightEye);
  const nose = warpPoint(mapped.landmarks.nose);
  const mouth = warpPoint(mapped.landmarks.mouth);

  if (gag.kind === 'googlyEyes') {
    const pupil = eyeRadius * (gag.derp ? 0.22 : 0.1);
    return (
      <Group>
        <GooglyEye
          center={leftEye}
          radius={eyeRadius}
          pupilX={gag.derp ? -pupil : pupil}
          pupilY={pupil}
        />
        <GooglyEye
          center={rightEye}
          radius={eyeRadius}
          pupilX={gag.derp ? pupil * 1.2 : pupil}
          pupilY={gag.derp ? -pupil * 0.4 : pupil}
        />
      </Group>
    );
  }

  if (gag.kind === 'clownNose') {
    const radius = mapped.interEyeDistance * 0.34 * scale;
    return (
      <Group origin={nose} transform={[{ rotate: mapped.rotationZ }]}>
        <Circle cx={nose.x} cy={nose.y + radius * 0.12} r={radius} color={NOSE_COLOR} />
        <Circle
          cx={nose.x - radius * 0.22}
          cy={nose.y - radius * 0.12}
          r={radius * 0.28}
          color='rgba(255, 255, 255, 0.45)'
        />
      </Group>
    );
  }

  if (gag.kind === 'mustache') {
    const width = mapped.interEyeDistance * 0.78 * scale;
    const height = mapped.interEyeDistance * 0.22 * scale;
    const origin = { x: mouth.x, y: mouth.y - height * 0.35 };
    return (
      <Group origin={origin} transform={[{ rotate: mapped.rotationZ }]}>
        <Path path={mustachePath(origin, width, height)} color={MUSTACHE_COLOR} />
      </Group>
    );
  }

  if (gag.kind === 'unibrow') {
    const thickness = mapped.interEyeDistance * 0.12 * scale;
    const left = { x: leftEye.x, y: leftEye.y - eyeRadius * 0.95 };
    const right = { x: rightEye.x, y: rightEye.y - eyeRadius * 0.95 };
    const origin = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
    return (
      <Group origin={origin} transform={[{ rotate: mapped.rotationZ }]}>
        <Path path={unibrowPath(left, right, thickness)} color={BROW_COLOR} />
      </Group>
    );
  }

  return null;
}

export function FilterGags({
  gags,
  mapped,
  warpPoint,
}: {
  gags?: FilterGag[];
  mapped: MappedFaceGeometry;
  warpPoint: (point: Point) => Point;
}) {
  if (!gags?.length) {
    return null;
  }

  return (
    <>
      {gags.map((gag, index) => (
        <GagLayer key={`${gag.kind}-${index}`} gag={gag} mapped={mapped} warpPoint={warpPoint} />
      ))}
    </>
  );
}
