import { Platform } from 'react-native';

export const SNAPCAM_YELLOW = '#FFFC00';
export const SNAPCAM_BLACK = '#050505';
export const SNAPCAM_GLASS = 'rgba(12, 12, 12, 0.55)';
export const SNAPCAM_GLASS_BORDER = 'rgba(255, 255, 255, 0.14)';

export const NO_FACE_MESSAGE = 'No face detected. Keep your face in frame and try again.';
export const DETECT_FAILED_MESSAGE = 'Could not check for a face. Try again.';
export const MISSING_MODEL_MESSAGE =
  'Face model is missing from this build. Stop Metro and run a native rebuild, then open SnapCam.';
export const CAPTURE_FAILED_MESSAGE = 'Could not take a photo. Try again.';
export const LIBRARY_PERMISSION_MESSAGE = 'Photo library access is required to pick a photo.';
export const EXPORT_FAILED_MESSAGE = 'Could not export this photo.';
export const SHARE_UNAVAILABLE_MESSAGE = 'Sharing is not available on this device.';

export function nativeRebuildCommand(): string {
  return Platform.OS === 'ios' ? 'npx expo run:ios' : 'npx expo run:android';
}

export function nativeRebuildHint(): string {
  return `SnapCam needs a native build (camera + MediaPipe). Stop Metro and run ${nativeRebuildCommand()}, then open the SnapCam app — not Expo Go.`;
}

export function nativeRebuildToast(): string {
  return `Rebuild the app with ${nativeRebuildCommand()} to enable face morphs.`;
}
