import { requireOptionalNativeModule } from 'expo-modules-core';

export type FaceMeshResult = {
  xy: number[];
};

type NativeModule = {
  detect(uri: string): Promise<FaceMeshResult | null>;
};

const native = requireOptionalNativeModule<NativeModule>('FaceLandmarker');

export function isFaceLandmarkerAvailable(): boolean {
  return native != null;
}

export async function detectFaceMesh(uri: string): Promise<FaceMeshResult | null> {
  if (!native) {
    throw new Error('NATIVE_MODULE_MISSING');
  }
  return native.detect(uri);
}
