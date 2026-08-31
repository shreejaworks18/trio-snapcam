import {
  Blur,
  Canvas,
  ColorMatrix,
  Group,
  Image,
  ImageShader,
  Paint,
  useImage,
  Vertices,
  type CanvasRef,
} from '@shopify/react-native-skia';
import { memo, useCallback, useMemo, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { OVERLAY_ASSETS } from './assets';
import { containImage, mapFaceGeometry, overlayAnchorPoint } from './faceGeometry';
import {
  buildWarpTextures,
  buildWarpVertices,
  hasFaceWarp,
  WARP_MESH_INDICES,
  warpCanvasPoint,
} from './faceWarp';
import { FilterGags } from './FilterGags';
import { getFaceFilter } from './filterCatalog';
import type {
  FaceFilter,
  FaceWarp,
  FilterOverlay,
  MappedFaceGeometry,
  Point,
  SessionPhoto,
} from './types';

type CanvasSize = { width: number; height: number };

type FaceFilterCanvasProps = {
  photo: SessionPhoto;
  filterId: string;
  canvasRef: Ref<CanvasRef>;
};

function GradeEffects({ matrix, blur }: { matrix?: number[]; blur?: number }) {
  if (!matrix && !blur) {
    return null;
  }
  return (
    <>
      {matrix ? <ColorMatrix matrix={matrix} /> : null}
      {blur ? <Blur blur={blur} mode='clamp' /> : null}
    </>
  );
}

function FilterOverlayImage({
  overlay,
  mapped,
  sunglasses,
  warpPoint,
}: {
  overlay: FilterOverlay;
  mapped: MappedFaceGeometry;
  sunglasses: ReturnType<typeof useImage>;
  warpPoint: (point: Point) => Point;
}) {
  const image = overlay.asset === OVERLAY_ASSETS.sunglasses ? sunglasses : null;
  if (!image) {
    return null;
  }
  const anchor = warpPoint(overlayAnchorPoint(mapped.landmarks, overlay.anchor));
  const width = overlay.scale * mapped.interEyeDistance;
  const aspect = image.height() / Math.max(image.width(), 1);
  const height = width * aspect;
  const cx = anchor.x + (overlay.offsetX ?? 0) * mapped.interEyeDistance;
  const cy = anchor.y + (overlay.offsetY ?? 0) * mapped.interEyeDistance;
  const rotate = overlay.rotationFromHead ? mapped.rotationZ : 0;

  return (
    <Group origin={{ x: cx, y: cy }} transform={[{ rotate }]}>
      <Image image={image} x={cx - width / 2} y={cy - height / 2} width={width} height={height} />
    </Group>
  );
}

function FaceOverlays({
  filter,
  mapped,
  sunglasses,
  warpPoint,
}: {
  filter: FaceFilter;
  mapped: MappedFaceGeometry;
  sunglasses: ReturnType<typeof useImage>;
  warpPoint: (point: Point) => Point;
}) {
  if (!filter.overlays?.length) {
    return null;
  }

  return (
    <>
      {filter.overlays.map((overlay, index) => (
        <FilterOverlayImage
          key={`${overlay.asset}-${index}`}
          overlay={overlay}
          mapped={mapped}
          sunglasses={sunglasses}
          warpPoint={warpPoint}
        />
      ))}
    </>
  );
}

function PhotoGrade({
  photoImage,
  mapped,
  matrix,
  blur,
}: {
  photoImage: NonNullable<ReturnType<typeof useImage>>;
  mapped: MappedFaceGeometry;
  matrix?: number[];
  blur?: number;
}) {
  return (
    <Image
      image={photoImage}
      x={mapped.layout.x}
      y={mapped.layout.y}
      width={mapped.layout.width}
      height={mapped.layout.height}
    >
      <GradeEffects matrix={matrix} blur={blur} />
    </Image>
  );
}

function WarpedPhoto({
  photoImage,
  mapped,
  warp,
  matrix,
  blur,
}: {
  photoImage: NonNullable<ReturnType<typeof useImage>>;
  mapped: MappedFaceGeometry;
  warp: FaceWarp;
  matrix?: number[];
  blur?: number;
}) {
  const textures = useMemo(() => buildWarpTextures(mapped.layout), [mapped]);
  const vertices = useMemo(
    () => buildWarpVertices(textures, mapped, warp),
    [mapped, textures, warp]
  );
  const gradePaint =
    matrix || blur ? (
      <Paint>
        <GradeEffects matrix={matrix} blur={blur} />
      </Paint>
    ) : undefined;

  return (
    <Group layer={gradePaint}>
      <Vertices
        vertices={vertices}
        textures={textures}
        indices={WARP_MESH_INDICES}
        mode='triangles'
      >
        <ImageShader
          image={photoImage}
          fit='fill'
          x={mapped.layout.x}
          y={mapped.layout.y}
          width={mapped.layout.width}
          height={mapped.layout.height}
        />
      </Vertices>
    </Group>
  );
}

function FilterLayers({
  photoImage,
  mapped,
  filter,
  sunglasses,
  warpPoint,
}: {
  photoImage: NonNullable<ReturnType<typeof useImage>>;
  mapped: MappedFaceGeometry;
  filter: FaceFilter;
  sunglasses: ReturnType<typeof useImage>;
  warpPoint: (point: Point) => Point;
}) {
  return (
    <>
      {hasFaceWarp(filter.warp) && filter.warp ? (
        <WarpedPhoto
          photoImage={photoImage}
          mapped={mapped}
          warp={filter.warp}
          matrix={filter.matrix}
          blur={filter.blur}
        />
      ) : (
        <PhotoGrade
          photoImage={photoImage}
          mapped={mapped}
          matrix={filter.matrix}
          blur={filter.blur}
        />
      )}
      <FilterGags gags={filter.gags} mapped={mapped} warpPoint={warpPoint} />
      <FaceOverlays filter={filter} mapped={mapped} sunglasses={sunglasses} warpPoint={warpPoint} />
    </>
  );
}

function FaceFilterCanvasInner({ photo, filterId, canvasRef }: FaceFilterCanvasProps) {
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const photoImage = useImage(photo.uri);
  const sunglasses = useImage(OVERLAY_ASSETS.sunglasses);
  const filter = getFaceFilter(filterId);

  const mapped = useMemo(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) {
      return null;
    }
    const layout = containImage(photo.width, photo.height, canvasSize.width, canvasSize.height);
    return mapFaceGeometry(photo.mesh, layout);
  }, [photo, canvasSize.height, canvasSize.width]);

  const warpPoint = useCallback(
    (point: Point) => (mapped ? warpCanvasPoint(point, mapped, filter.warp) : point),
    [filter.warp, mapped]
  );

  const onLayout = useCallback((width: number, height: number) => {
    setCanvasSize((current) =>
      current.width === width && current.height === height ? current : { width, height }
    );
  }, []);

  return (
    <View
      style={styles.fill}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        onLayout(width, height);
      }}
    >
      {canvasSize.width > 0 && canvasSize.height > 0 ? (
        <Canvas ref={canvasRef} style={{ width: canvasSize.width, height: canvasSize.height }}>
          {photoImage && mapped ? (
            <FilterLayers
              photoImage={photoImage}
              mapped={mapped}
              filter={filter}
              sunglasses={sunglasses}
              warpPoint={warpPoint}
            />
          ) : null}
        </Canvas>
      ) : null}
    </View>
  );
}

function canvasPropsEqual(prev: FaceFilterCanvasProps, next: FaceFilterCanvasProps): boolean {
  return (
    prev.filterId === next.filterId &&
    prev.canvasRef === next.canvasRef &&
    prev.photo.uri === next.photo.uri &&
    prev.photo.width === next.photo.width &&
    prev.photo.height === next.photo.height &&
    prev.photo.mesh === next.photo.mesh
  );
}

export const FaceFilterCanvas = memo(FaceFilterCanvasInner, canvasPropsEqual);

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
