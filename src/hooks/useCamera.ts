import { useRef, useState, useCallback, useEffect } from 'react';
import { requestCamera, stopCamera, CameraError } from '../services/cameraService';

export interface CameraHookState {
  stream: MediaStream | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  isLoading: boolean;
  error: CameraError | null;
  errorMessage: string | null;
  isActive: boolean;
  start: () => Promise<void>;
  stop: () => void;
}

export function useCamera(): CameraHookState {
  const videoRef = useRef<HTMLVideoElement>(null!);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<CameraError | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setErrorMessage(null);

    const result = await requestCamera();

    if (result.error || !result.stream) {
      setError(result.error);
      setErrorMessage(result.errorMessage);
      setIsLoading(false);
      return;
    }

    streamRef.current = result.stream;
    setStream(result.stream);
    setIsActive(true);

    // Attach to video element once it's rendered
    if (videoRef.current) {
      videoRef.current.srcObject = result.stream;
      await videoRef.current.play().catch(() => {});
    }

    setIsLoading(false);
  }, []);

  const stop = useCallback(() => {
    stopCamera(streamRef.current);
    streamRef.current = null;
    setStream(null);
    setIsActive(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Attach stream when videoRef becomes available
  useEffect(() => {
    if (stream && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera(streamRef.current);
    };
  }, []);

  return { stream, videoRef, isLoading, error, errorMessage, isActive, start, stop };
}
