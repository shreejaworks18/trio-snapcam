export default {
  name: 'SnapCam',
  slug: 'snapcam',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'snapcam',
  userInterfaceStyle: 'dark',
  newArchEnabled: false,
  splash: {
    image: './assets/icon.png',
    resizeMode: 'contain',
    backgroundColor: '#050505',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.snapcam.app',
    infoPlist: {
      NSCameraUsageDescription: 'SnapCam uses the camera to take a still photo for face lenses.',
      NSPhotoLibraryUsageDescription: 'SnapCam uses your photo library so you can apply lenses to an existing photo.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/icon.png',
      backgroundColor: '#050505',
    },
    package: 'com.snapcam.app',
    permissions: [
      'android.permission.CAMERA',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_EXTERNAL_STORAGE',
    ],
  },
  plugins: [
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
          deploymentTarget: '15.5',
        },
      },
    ],
    'expo-router',
    [
      'expo-image-picker',
      {
        photosPermission: 'SnapCam uses your photos so you can apply face lenses.',
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission: 'Allow SnapCam to use the camera so you can take a still for face lenses.',
      },
    ],
  ],
};
