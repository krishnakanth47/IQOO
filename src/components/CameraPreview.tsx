import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { CameraError } from '../services/cameraService';
import { SignalQuality } from '../utils/types';

interface CameraPreviewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  isActive: boolean;
  isLoading: boolean;
  error: CameraError | null;
  errorMessage: string | null;
  signalQuality: SignalQuality;
  faceDetected: boolean;
  onManualMode: () => void;
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  videoRef,
  isActive,
  isLoading,
  error,
  errorMessage,
  signalQuality,
  faceDetected,
  onManualMode,
}) => {
  const qualityColors: Record<SignalQuality, string> = {
    STRONG: '#00ff88',
    WEAK: '#ffd600',
    LOST: '#ff6b35',
    UNAVAILABLE: '#666',
  };

  const qualityLabel: Record<SignalQuality, string> = {
    STRONG: 'SIGNAL STRONG',
    WEAK: 'SIGNAL WEAK',
    LOST: 'FACE NOT DETECTED',
    UNAVAILABLE: 'CAMERA INACTIVE',
  };

  return (
    <div className="glass-card p-3 relative overflow-hidden">
      {/* Camera feed or placeholder */}
      <div className="relative w-full aspect-[4/3] max-w-[160px] mx-auto rounded-lg overflow-hidden bg-[#050510]">
        {isActive && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
            aria-label="Camera feed for player monitoring"
          />
        )}

        {!isActive && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2">
                <div
                  className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin-slow"
                  style={{ borderColor: '#00f5ff', borderTopColor: 'transparent' }}
                />
                <span className="label-tag text-[10px]">CONNECTING</span>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-2xl mb-1">📷</div>
                <span className="label-tag text-[10px]">CAMERA OFF</span>
              </div>
            )}
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1f] p-2 text-center">
            <div>
              <div className="text-xl mb-1">⚠️</div>
              <p className="text-[10px] text-gray-400 leading-tight">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Face detection indicator */}
        {isActive && (
          <div className="absolute bottom-1 left-1 right-1">
            <div
              className="rounded px-1 py-0.5 text-center"
              style={{ backgroundColor: 'rgba(2,2,6,0.8)' }}
            >
              <span
                className="label-tag text-[9px]"
                style={{ color: qualityColors[signalQuality] }}
              >
                {faceDetected ? '👁 TRACKING' : '◌ SEARCHING'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Status line */}
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div
            className="pulse-dot"
            style={{
              backgroundColor: qualityColors[signalQuality],
              boxShadow: `0 0 6px ${qualityColors[signalQuality]}`,
            }}
          />
          <span className="label-tag text-[10px]" style={{ color: qualityColors[signalQuality] }}>
            {qualityLabel[signalQuality]}
          </span>
        </div>
      </div>

      {/* Privacy indicator */}
      {isActive && (
        <div className="mt-2 pt-2 border-t border-[rgba(0,245,255,0.08)]">
          <p className="text-[9px] text-gray-500 leading-tight">
            🔒 Processed locally · No video stored
          </p>
        </div>
      )}

      {/* Manual mode fallback button */}
      {error && (
        <button
          onClick={onManualMode}
          className="mt-2 w-full btn-secondary py-2 text-[10px]"
          aria-label="Switch to manual mode"
        >
          USE MANUAL MODE
        </button>
      )}
    </div>
  );
};
