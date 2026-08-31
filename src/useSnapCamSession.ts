import { useCanvasRef } from '@shopify/react-native-skia';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import {
  CAPTURE_FAILED_MESSAGE,
  DETECT_FAILED_MESSAGE,
  EXPORT_FAILED_MESSAGE,
  LIBRARY_PERMISSION_MESSAGE,
  MISSING_MODEL_MESSAGE,
  NO_FACE_MESSAGE,
  SHARE_UNAVAILABLE_MESSAGE,
  nativeRebuildToast,
} from './constants';
import { detectFaceMesh, isFaceLandmarkerAvailable, prepareSessionPhoto } from './detectFaceMesh';
import {
  getExpoCameraModule,
  isExpoCameraAvailable,
  useUnavailableCameraPermissions,
  type CameraType,
  type CameraViewInstance,
} from './expoCamera';
import { ORIGINAL_FILTER } from './filterCatalog';
import { showToast } from './toast';
import type { SessionPhoto } from './types';

const useCameraPermissions =
  getExpoCameraModule()?.useCameraPermissions ?? useUnavailableCameraPermissions;

export function useSnapCamSession() {
  const canvasRef = useCanvasRef();
  const cameraRef = useRef<CameraViewInstance>(null);
  const busyRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [cameraReady, setCameraReady] = useState(false);
  const [sessionPhoto, setSessionPhoto] = useState<SessionPhoto | null>(null);
  const [selectedFilterId, setSelectedFilterId] = useState(ORIGINAL_FILTER.id);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPickingLibrary, setIsPickingLibrary] = useState(false);
  const pickingRef = useRef(false);
  const nativeReady = isFaceLandmarkerAvailable() && isExpoCameraAvailable();

  const runDetection = useCallback(async (uri: string, width: number, height: number) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setIsDetecting(true);
    setSessionPhoto(null);
    try {
      const photo = await prepareSessionPhoto(uri, width, height);
      const mesh = await detectFaceMesh(photo.uri);
      if (!mesh) {
        showToast(NO_FACE_MESSAGE);
        return;
      }
      setSessionPhoto({
        uri: photo.uri,
        width: photo.width,
        height: photo.height,
        mesh,
      });
    } catch (error) {
      console.warn('[SnapCam] face detect failed', error);
      const message = error instanceof Error ? error.message : '';
      const toast =
        message === 'NATIVE_MODULE_MISSING'
          ? nativeRebuildToast()
          : message.includes('MISSING_MODEL') || message.includes('FaceLandmarkerError error 0')
            ? MISSING_MODEL_MESSAGE
            : DETECT_FAILED_MESSAGE;
      showToast(toast);
    } finally {
      busyRef.current = false;
      setIsDetecting(false);
    }
  }, []);

  const handleFlip = useCallback(() => {
    setFacing((current) => (current === 'front' ? 'back' : 'front'));
  }, []);

  const handleCapture = useCallback(async () => {
    if (!cameraReady || busyRef.current) {
      return;
    }
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 1 });
      if (!photo?.uri) {
        return;
      }
      await runDetection(photo.uri, photo.width, photo.height);
    } catch {
      showToast(CAPTURE_FAILED_MESSAGE);
    }
  }, [cameraReady, runDetection]);

  const handleLibrary = useCallback(async () => {
    if (busyRef.current || pickingRef.current) {
      return;
    }
    const response = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!response.granted) {
      showToast(LIBRARY_PERMISSION_MESSAGE);
      return;
    }

    pickingRef.current = true;
    setIsPickingLibrary(true);
    setCameraReady(false);
    try {
      await new Promise<void>((resolve) => setTimeout(resolve, 400));
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: false,
        exif: false,
      });

      if (result.canceled || !result.assets[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      await runDetection(asset.uri, asset.width ?? 0, asset.height ?? 0);
    } catch (error) {
      console.warn('[SnapCam] library pick failed', error);
      showToast(DETECT_FAILED_MESSAGE);
    } finally {
      pickingRef.current = false;
      setIsPickingLibrary(false);
    }
  }, [runDetection]);

  const handleRetake = useCallback(() => {
    setSessionPhoto(null);
    setCameraReady(false);
  }, []);

  const handleExport = useCallback(async () => {
    if (busyRef.current || isExporting) {
      return;
    }
    busyRef.current = true;
    setIsExporting(true);
    try {
      const snapshot = await canvasRef.current?.makeImageSnapshotAsync();
      if (!snapshot) {
        showToast(EXPORT_FAILED_MESSAGE);
        return;
      }
      const base64 = snapshot.encodeToBase64();
      const dir = FileSystem.cacheDirectory;
      if (!dir) {
        showToast(EXPORT_FAILED_MESSAGE);
        return;
      }
      const uri = `${dir}snapcam-${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(uri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (!(await Sharing.isAvailableAsync())) {
        showToast(SHARE_UNAVAILABLE_MESSAGE);
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
    } catch {
      showToast(EXPORT_FAILED_MESSAGE);
    } finally {
      busyRef.current = false;
      setIsExporting(false);
    }
  }, [canvasRef, isExporting]);

  const showCamera =
    nativeReady &&
    permission?.granted === true &&
    !sessionPhoto &&
    !isDetecting &&
    !isPickingLibrary;

  return {
    canvasRef,
    cameraRef,
    permission,
    requestPermission,
    facing,
    sessionPhoto,
    selectedFilterId,
    setSelectedFilterId,
    isDetecting,
    isExporting,
    nativeReady,
    showCamera,
    setCameraReady,
    handleFlip,
    handleCapture,
    handleLibrary,
    handleRetake,
    handleExport,
  };
}
