/**
 * faceDetectionService.ts
 * Wraps MediaPipe Face Landmarker for real-time face and eye landmark detection.
 * Uses the WASM-based model loaded from CDN.
 */

import { FaceLandmarker, FilesetResolver, FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import { MEDIAPIPE_CDN } from '../utils/constants';

let faceLandmarker: FaceLandmarker | null = null;
let isInitializing = false;
let initPromise: Promise<boolean> | null = null;

export async function initFaceLandmarker(): Promise<boolean> {
  if (faceLandmarker) return true;
  if (initPromise) return initPromise;

  isInitializing = true;
  initPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_CDN);

      faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
        runningMode: 'VIDEO',
        numFaces: 1,
      });

      isInitializing = false;
      return true;
    } catch (err) {
      console.warn('FaceLandmarker GPU init failed, trying CPU:', err);
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_CDN);
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'CPU',
          },
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        isInitializing = false;
        return true;
      } catch (cpuErr) {
        console.error('FaceLandmarker CPU init also failed:', cpuErr);
        isInitializing = false;
        return false;
      }
    }
  })();

  return initPromise;
}

export function isLandmarkerReady(): boolean {
  return faceLandmarker !== null;
}

export function detectFaceLandmarks(
  video: HTMLVideoElement,
  timestampMs: number
): FaceLandmarkerResult | null {
  if (!faceLandmarker) return null;
  if (video.readyState < 2) return null;

  try {
    return faceLandmarker.detectForVideo(video, timestampMs);
  } catch {
    return null;
  }
}

export function disposeFaceLandmarker(): void {
  if (faceLandmarker) {
    faceLandmarker.close();
    faceLandmarker = null;
    initPromise = null;
  }
}
