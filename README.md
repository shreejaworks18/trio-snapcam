# SnapCam

Isolated Expo app for still-photo face lenses. Capture or pick a photo once, MediaPipe detects a face mesh once, then Skia draws every lens instantly.

This is **not** live AR. It is not Expo Go. Camera + MediaPipe ship in a native binary.

## Run

```bash
npm install
npx expo run:ios
# or
npx expo run:android
```

`npx expo start` only reloads JS. After cloning or changing `modules/face-landmarker`, install a new binary with `run:ios` / `run:android`.

## Flow

1. Allow camera (front by default; flip and library pick are available).
2. Snap or pick a still. JPEG is baked (max 2048px display; native infers at 1280).
3. Face Landmarker returns a 478-point mesh. No face → toast and stay on camera.
4. Pick a lens. Switching lenses only re-renders Skia — no re-detect.
5. Share exports a PNG snapshot of the canvas. Retake clears the session.

## Stack

| Layer      | Job                                      | Tool                                          |
| ---------- | ---------------------------------------- | --------------------------------------------- |
| App / UI   | Camera, picker, catalog, share           | React Native / Expo 53                        |
| Perception | 478-point face mesh on a still           | Local Expo module + MediaPipe Face Landmarker |
| Rendering  | Full-image warp, color, blur, gags, PNG  | React Native Skia                             |

Do not clip grades or warps to a face oval. That produces a hard seam on the photo.
