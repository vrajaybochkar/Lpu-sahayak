import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, RotateCcw, X } from 'lucide-react';
import { formatFullISTStamp } from '../data/sahayakData';
import { GpsLocationState, TaskItem, WorkerProfile } from '../types/sahayak';

interface ProofCameraModalProps {
  task: TaskItem;
  worker: WorkerProfile;
  gpsState: GpsLocationState;
  onClose: () => void;
  onSubmitProof: (imageUrl: string, capturedAtIST: string) => void;
}

function burnWatermarkOnCanvas(params: {
  source: HTMLVideoElement | HTMLImageElement;
  sourceWidth: number;
  sourceHeight: number;
  worker: WorkerProfile;
  task: TaskItem;
  gpsState: GpsLocationState;
  capturedAtIST: string;
}): string {
  const { source, sourceWidth, sourceHeight, worker, task, gpsState, capturedAtIST } = params;

  const maxWidth = 960;
  const scale = sourceWidth > maxWidth ? maxWidth / sourceWidth : 1;
  const width = Math.max(320, Math.round(sourceWidth * scale));
  const height = Math.max(240, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(source, 0, 0, width, height);

  // Tamper-proof Geo-Time Watermark badge in bottom-right corner
  const lines = [
    `${worker.staffId} · ${worker.name}`,
    `${task.code} · ${task.zone || 'LPU Campus'}`,
    `${capturedAtIST}`,
    `GPS: ${gpsState.lat.toFixed(4)}° N, ${gpsState.lng.toFixed(4)}° E`,
  ];

  const fontSize = Math.max(13, Math.round(width * 0.021));
  const lineHeight = Math.round(fontSize * 1.38);
  const padX = Math.round(fontSize * 0.9);
  const padY = Math.round(fontSize * 0.7);
  const margin = Math.round(width * 0.025);

  ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
  let maxTextWidth = 0;
  for (const line of lines) {
    const measured = ctx.measureText(line).width;
    if (measured > maxTextWidth) maxTextWidth = measured;
  }

  const boxWidth = Math.min(width - margin * 2, Math.ceil(maxTextWidth + padX * 2 + 8));
  const boxHeight = lines.length * lineHeight + padY * 2;
  const boxX = width - boxWidth - margin;
  const boxY = height - boxHeight - margin;

  // Dark translucent card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 10);
  ctx.fill();

  // LPU Saffron left accent bar
  ctx.fillStyle = '#F37021';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, 5, boxHeight, [10, 0, 0, 10]);
  ctx.fill();

  // Subtle border
  ctx.strokeStyle = 'rgba(243, 112, 33, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 10);
  ctx.stroke();

  // Watermark text lines
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? '#FDBA74' : '#F8FAFC';
    ctx.font =
      idx === 0
        ? `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`
        : `600 ${Math.max(11, fontSize - 1)}px "JetBrains Mono", monospace`;
    ctx.fillText(line, boxX + padX + 4, boxY + padY + idx * lineHeight, boxWidth - padX * 2 - 6);
  });

  return canvas.toDataURL('image/jpeg', 0.88);
}

export const ProofCameraModal: React.FC<ProofCameraModalProps> = ({
  task,
  worker,
  gpsState,
  onClose,
  onSubmitProof,
}) => {
  const [liveIST, setLiveIST] = useState<string>(() => formatFullISTStamp());
  const [streamActive, setStreamActive] = useState(false);
  const [cameraStatusMsg, setCameraStatusMsg] = useState<string>('Starting rear camera...');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedAtIST, setCapturedAtIST] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
  }, []);

  const startRearCamera = useCallback(async () => {
    stopCamera();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraStatusMsg('Live viewfinder unavailable — tap Device Camera below.');
      return;
    }

    setCameraStatusMsg('Starting rear camera...');
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      streamRef.current = stream;
      setStreamActive(true);
      setCameraStatusMsg('');

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch {
      setStreamActive(false);
      setCameraStatusMsg('Camera permission blocked — tap Device Camera / Upload below.');
    }
  }, [stopCamera]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveIST(formatFullISTStamp());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    startRearCamera();
    return () => {
      stopCamera();
    };
  }, [startRearCamera, stopCamera]);

  const handleSnapFromVideo = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return;

    const stamp = formatFullISTStamp();
    const dataUrl = burnWatermarkOnCanvas({
      source: video,
      sourceWidth: video.videoWidth,
      sourceHeight: video.videoHeight,
      worker,
      task,
      gpsState,
      capturedAtIST: stamp,
    });

    if (dataUrl) {
      setCapturedAtIST(stamp);
      setCapturedUrl(dataUrl);
      stopCamera();
    }
  };

  const handleNativeCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const stamp = formatFullISTStamp();
      const dataUrl = burnWatermarkOnCanvas({
        source: img,
        sourceWidth: img.naturalWidth || 960,
        sourceHeight: img.naturalHeight || 720,
        worker,
        task,
        gpsState,
        capturedAtIST: stamp,
      });
      URL.revokeObjectURL(objectUrl);
      if (dataUrl) {
        setCapturedAtIST(stamp);
        setCapturedUrl(dataUrl);
        stopCamera();
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
    e.target.value = '';
  };

  const handleRetake = () => {
    setCapturedUrl(null);
    setCapturedAtIST('');
    startRearCamera();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-proof-title"
      className="fixed inset-0 bg-dark-surface-container-lowest/85 backdrop-blur-xs z-50 flex items-center justify-center p-3"
    >
      <div className="w-full max-w-[400px] bg-white border-2 border-lpu-orange rounded-3xl p-4 flex flex-col gap-3 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold text-light-primary uppercase truncate">
              {task.code} · PROOF OF WORK
            </p>
            <h3 id="camera-proof-title" className="font-title text-base font-extrabold text-light-on-surface truncate">
              {capturedUrl ? 'Verify Watermarked Proof' : 'Capture Proof Photo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close camera modal"
            className="w-9 h-9 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewfinder or Watermarked Captured Preview */}
        <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-light-inverse-surface border border-light-outline-variant flex items-center justify-center">
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt={`Watermarked proof for ${task.code}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              {streamActive && (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              )}

              {/* Viewfinder HUD Overlay */}
              {!streamActive && (
                <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-white">
                  <Camera className="w-10 h-10 text-lpu-orange" />
                  <p className="font-body text-xs text-slate-200">{cameraStatusMsg}</p>
                </div>
              )}

              {/* Corner Viewfinder Brackets */}
              <div className="pointer-events-none absolute inset-3 border border-white/25 rounded-xl" />

              {/* Live Geo-Time Preview HUD */}
              <div className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-xl bg-slate-950/75 px-2.5 py-1.5 text-[10px] font-mono text-white flex flex-col gap-0.5 border border-lpu-orange/40">
                <span className="font-bold text-orange-300 truncate">
                  {worker.staffId} · {worker.name}
                </span>
                <span className="truncate">
                  {gpsState.lat.toFixed(4)}° N, {gpsState.lng.toFixed(4)}° E · {liveIST}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Hidden Native Rear Camera Fallback Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleNativeCameraFile}
          className="hidden"
        />

        {/* Controls */}
        {capturedUrl ? (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleRetake}
                className="min-h-[48px] px-4 rounded-xl bg-light-surface-container text-light-on-surface font-label text-sm font-bold inline-flex items-center justify-center gap-1.5 border border-light-outline-variant cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={() => onSubmitProof(capturedUrl, capturedAtIST)}
                className="min-h-[48px] flex-1 px-4 rounded-xl bg-success text-white font-label text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Submit Proof &amp; Complete Duty</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {streamActive && (
              <button
                type="button"
                onClick={handleSnapFromVideo}
                className="min-h-[52px] w-full px-4 rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:bg-terracotta active:scale-95 cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                <span>Snap Photo</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`min-h-[46px] w-full px-4 rounded-xl font-label text-xs font-bold inline-flex items-center justify-center gap-2 border cursor-pointer ${
                streamActive
                  ? 'bg-light-surface-container text-light-on-surface border-light-outline-variant'
                  : 'bg-lpu-orange text-light-on-primary-container border-lpu-orange font-extrabold'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>{streamActive ? 'Or Use Device Camera / Upload Photo' : 'Open Device Camera / Upload Photo'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
