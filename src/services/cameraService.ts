/**
 * cameraService.ts
 * Manages camera stream lifecycle with graceful error handling.
 * Does NOT record or store video — only provides a MediaStream for analysis.
 */

export type CameraError =
  | 'PERMISSION_DENIED'
  | 'CAMERA_UNAVAILABLE'
  | 'CAMERA_BUSY'
  | 'UNSUPPORTED_BROWSER'
  | 'UNKNOWN';

export interface CameraResult {
  stream: MediaStream | null;
  error: CameraError | null;
  errorMessage: string | null;
}

export async function requestCamera(): Promise<CameraResult> {
  // Check browser support
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      stream: null,
      error: 'UNSUPPORTED_BROWSER',
      errorMessage: "Camera monitoring isn't supported by this browser.",
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user',
      },
      audio: false,
    });

    return { stream, error: null, errorMessage: null };
  } catch (err: unknown) {
    const error = err as DOMException;
    return classifyError(error);
  }
}

function classifyError(err: DOMException): CameraResult {
  const result: CameraResult = { stream: null, error: null, errorMessage: null };

  if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
    result.error = 'PERMISSION_DENIED';
    result.errorMessage = 'Camera permission is required for player monitoring.';
  } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
    result.error = 'CAMERA_UNAVAILABLE';
    result.errorMessage = 'Camera unavailable.';
  } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
    result.error = 'CAMERA_BUSY';
    result.errorMessage = 'Camera is being used by another application.';
  } else if (err.name === 'TypeError') {
    result.error = 'UNSUPPORTED_BROWSER';
    result.errorMessage = "Camera monitoring isn't supported by this browser.";
  } else {
    result.error = 'UNKNOWN';
    result.errorMessage = 'Camera initialization failed. Switching to manual mode.';
  }

  return result;
}

export function stopCamera(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach(track => track.stop());
}
