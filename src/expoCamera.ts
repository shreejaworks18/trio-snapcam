import { requireOptionalNativeModule } from 'expo-modules-core';
import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';

export type CameraType = 'front' | 'back';

export type CameraPermission = {
  granted: boolean;
  canAskAgain: boolean;
};

export type CameraViewInstance = {
  takePictureAsync: (options?: { quality?: number }) => Promise<
    | {
        uri: string;
        width: number;
        height: number;
      }
    | undefined
  >;
};

type CameraViewProps = ViewProps & {
  ref?: { current: CameraViewInstance | null };
  facing?: CameraType;
  mode?: 'picture' | 'video';
  mirror?: boolean;
  onCameraReady?: () => void;
};

type CameraPermissionsHook = () => [
  CameraPermission | null,
  () => Promise<CameraPermission | undefined>,
];

type ExpoCameraModule = {
  CameraView: ComponentType<CameraViewProps>;
  useCameraPermissions: CameraPermissionsHook;
};

let cached: ExpoCameraModule | null | undefined;

export function getExpoCameraModule(): ExpoCameraModule | null {
  if (cached !== undefined) {
    return cached;
  }

  if (requireOptionalNativeModule('ExpoCamera') == null) {
    cached = null;
    return null;
  }

  try {
    cached = require('expo-camera') as ExpoCameraModule;
    return cached;
  } catch {
    cached = null;
    return null;
  }
}

export function isExpoCameraAvailable(): boolean {
  return getExpoCameraModule() != null;
}

export function useUnavailableCameraPermissions(): ReturnType<CameraPermissionsHook> {
  return [null, async () => undefined];
}
