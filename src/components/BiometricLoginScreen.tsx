import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Clock,
  GraduationCap,
  LocateFixed,
  LocateOff,
  Lock,
  MapPin,
  RefreshCw,
  ScanFace,
  Video,
  VideoOff,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatFullISTStamp } from '../data/sahayakData';

export const BiometricLoginScreen: React.FC = () => {
  const {
    workerProfile,
    activeAssignedZone,
    gpsState,
    insideCampus,
    toggleInsideCampus,
    refreshLiveGps,
    completeBiometricLogin,
  } = useCampus();

  const [liveISTStamp, setLiveISTStamp] = useState<string>(() => formatFullISTStamp());
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'matched'>('idle');
  const [cameraActive, setCameraActive] = useState(false);
  const [mapInteractive, setMapInteractive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveISTStamp(formatFullISTStamp());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!insideCampus) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      setScanState('idle');
    }
  }, [insideCampus]);

  const startCameraStream = async (): Promise<boolean> => {
    if (!insideCampus) return false;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 320 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      await new Promise<void>((resolve) => {
        window.setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
          resolve();
        }, 120);
      });
      return true;
    } catch {
      setCameraActive(false);
      return false;
    }
  };

  const toggleLiveCamera = async () => {
    if (!insideCampus) return;

    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      return;
    }

    await startCameraStream();
  };

  const handleFaceScan = async () => {
    if (!insideCampus || scanState === 'scanning' || !workerProfile) return;

    setScanState('scanning');

    if (!cameraActive) {
      await startCameraStream();
    }

    let snapshotUrl: string | undefined;
    const video = videoRef.current;
    if (video && video.readyState >= 2 && video.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, 240, 240);
        snapshotUrl = canvas.toDataURL('image/jpeg', 0.82);
      }
    }

    window.setTimeout(() => {
      setScanState('matched');
      window.setTimeout(() => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setCameraActive(false);
        setScanState('idle');
        completeBiometricLogin(snapshotUrl);
      }, 650);
    }, 650);
  };

  if (!workerProfile) return null;

  const mapEmbedUrl = `https://maps.google.com/maps?q=${gpsState.lat.toFixed(6)},${gpsState.lng.toFixed(
    6
  )}&z=16&output=embed`;

  return (
    <div className="min-h-screen flex flex-col gap-4 p-5 pb-28 bg-[#F8FAFC]">
      {/* App Header + Live IST Clock */}
      <header className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-lpu-orange text-light-on-primary-container flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-title text-lg font-extrabold text-light-on-surface leading-tight truncate">
              LPU Sahayak
            </h1>
            <p className="font-label text-xs font-semibold text-light-on-surface-variant truncate">
              Daily Biometric Check-In
            </p>
          </div>
        </div>

        {/* Enrolled Worker Identity Card (Pre-bound from localStorage) */}
        <div className="bg-white border border-light-outline-variant rounded-2xl p-3 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {workerProfile.referenceFaceUrl && (
              <img
                src={workerProfile.referenceFaceUrl}
                alt={workerProfile.name}
                className="w-11 h-11 rounded-full object-cover border-2 border-lpu-orange shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold text-light-primary truncate">
                {workerProfile.staffId} · {workerProfile.role}
              </p>
              <p className="font-title text-sm font-extrabold text-light-on-surface truncate">
                {workerProfile.name}
              </p>
              <p className="font-label text-[11px] text-light-on-surface-variant truncate">
                {activeAssignedZone
                  ? `Hostel / Zone: ${activeAssignedZone}`
                  : 'Hostel / Mess assigned by Warden'}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container font-mono text-[10px] font-bold text-light-on-surface tabular-nums shrink-0">
            <Clock className="w-3 h-3 text-lpu-orange shrink-0" />
            <span>{liveISTStamp.split(',')[1]?.trim() || liveISTStamp}</span>
          </div>
        </div>
      </header>

      {/* Live GPS Geofence + Interactive Google Maps Embed */}
      <main className="flex flex-col gap-4">
        <section
          aria-label="Campus GPS verification and live map"
          className="bg-white border border-light-outline-variant rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs"
        >
          <div
            className={`${
              insideCampus
                ? 'bg-success-container text-on-success-container border-success/30'
                : 'bg-light-error-container text-light-on-error-container border-light-error/30'
            } border rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {insideCampus ? (
                <LocateFixed className="w-5 h-5 shrink-0" />
              ) : (
                <LocateOff className="w-5 h-5 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-label text-sm font-bold leading-tight">
                  {insideCampus ? 'Inside LPU Campus' : 'GPS Not Verified'}
                </p>
                <p className="font-mono text-[11px] tabular-nums truncate">
                  {gpsState.lat.toFixed(4)}° N, {gpsState.lng.toFixed(4)}° E ·{' '}
                  {gpsState.distanceMeters.toLocaleString('en-IN')}m from Main Gate
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={refreshLiveGps}
                aria-label="Refresh live GPS coordinates"
                className="w-8 h-8 rounded-full bg-white text-light-on-surface border border-light-outline-variant flex items-center justify-center active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleInsideCampus}
                className="min-h-[32px] px-2.5 rounded-full bg-white text-light-on-surface font-label text-[11px] font-bold border border-light-outline-variant active:scale-95 cursor-pointer"
              >
                Test GPS
              </button>
            </div>
          </div>

          {/* Compact Google Maps Embed Centered on Live Coordinates */}
          <div
            onMouseLeave={() => setMapInteractive(false)}
            className="relative rounded-xl overflow-hidden border border-light-outline-variant bg-light-surface-container"
          >
            <iframe
              title="LPU Campus Live GPS Map"
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className={`w-full h-36 border-0 block ${
                mapInteractive ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            />
            {!mapInteractive && (
              <button
                type="button"
                onClick={() => setMapInteractive(true)}
                aria-label="Tap to pan or zoom map"
                className="absolute inset-x-0 top-0 h-36 bg-transparent flex items-end justify-end p-2 cursor-pointer"
              >
                <span className="px-2 py-0.5 rounded-full bg-slate-900/75 text-white font-label text-[10px] font-bold">
                  Tap to Pan/Zoom Map
                </span>
              </button>
            )}
            <div className="px-2.5 py-1.5 bg-white/95 border-t border-light-outline-variant flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 font-bold text-light-on-surface truncate">
                <MapPin className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
                <span>
                  {gpsState.source === 'live-gps'
                    ? 'Live GPS'
                    : gpsState.source === 'demo-override'
                    ? 'Simulated GPS'
                    : 'LPU Phagwara Fallback'}
                </span>
              </span>
              <span
                className={`font-bold ${
                  insideCampus ? 'text-on-success-container' : 'text-light-error'
                }`}
              >
                {insideCampus ? 'Geofence OK' : 'Outside 2.5km'}
              </span>
            </div>
          </div>
        </section>

        {/* Circular Face & Eye Camera Scanner */}
        <section
          aria-label="Face and eye camera scanner"
          className="bg-white border border-light-outline-variant rounded-3xl p-5 flex flex-col items-center justify-center gap-3.5 shadow-xs"
        >
          <div
            className={`relative w-48 h-48 rounded-full border-4 border-dashed ${
              insideCampus ? 'border-lpu-orange' : 'border-light-error opacity-85'
            } bg-light-inverse-surface flex items-center justify-center overflow-hidden`}
          >
            {cameraActive && insideCampus && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            )}

            <div
              className={`${
                cameraActive && insideCampus ? 'absolute inset-0 bg-slate-950/35' : ''
              } flex flex-col items-center justify-center gap-2 text-center p-4`}
            >
              {!insideCampus ? (
                <Lock className="w-11 h-11 text-light-error" />
              ) : (
                <ScanFace
                  className={`w-12 h-12 text-lpu-orange ${
                    scanState === 'scanning' ? 'animate-pulse' : ''
                  }`}
                />
              )}
              <span className="px-3 py-1 rounded-full bg-dark-surface-container-high text-dark-on-surface font-mono text-[11px] font-bold tabular-nums">
                {!insideCampus
                  ? 'GPS LOCKED'
                  : scanState === 'scanning'
                  ? 'VERIFYING FACE...'
                  : scanState === 'matched'
                  ? `${workerProfile.staffId} · VERIFIED`
                  : 'READY · FACE CHECK-IN'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!insideCampus}
            onClick={toggleLiveCamera}
            className={`min-h-[36px] px-3.5 rounded-full border font-label text-xs font-semibold inline-flex items-center gap-1.5 ${
              insideCampus
                ? 'bg-light-surface-container text-light-on-surface border-light-outline-variant cursor-pointer'
                : 'bg-light-surface-container-highest text-light-on-surface-variant border-light-outline-variant opacity-60 cursor-not-allowed'
            }`}
          >
            {cameraActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            <span>
              {!insideCampus
                ? 'Camera Locked (Verify GPS)'
                : cameraActive
                ? 'Stop Camera'
                : 'Enable Live Camera'}
            </span>
          </button>

          <div className="text-center">
            <h2 className="font-title text-lg font-extrabold text-light-on-surface">
              {!insideCampus
                ? 'Scanning Not Allowed'
                : scanState === 'scanning'
                ? 'चेहरा सत्यापित किया जा रहा है...'
                : scanState === 'matched'
                ? `${workerProfile.staffId} · ${workerProfile.name}`
                : `Welcome Back, ${workerProfile.name}`}
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant mt-1">
              {!insideCampus
                ? 'Verify campus GPS first to unlock daily face check-in.'
                : scanState === 'matched'
                ? 'Attendance marked · Opening Today’s Duty...'
                : 'Verify your face against your registered biometric profile'}
            </p>
          </div>
        </section>

        {/* Single Primary CTA */}
        <button
          type="button"
          onClick={handleFaceScan}
          disabled={!insideCampus || scanState === 'scanning'}
          className={`min-h-[56px] w-full px-5 py-3.5 rounded-2xl font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-transform duration-100 ${
            insideCampus
              ? 'bg-lpu-orange text-light-on-primary-container active:bg-terracotta active:scale-95 cursor-pointer'
              : 'bg-light-surface-container-highest text-light-on-surface-variant border border-light-outline-variant opacity-75 cursor-not-allowed'
          }`}
        >
          {insideCampus ? <Camera className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          <span>
            {!insideCampus
              ? 'GPS Required to Scan'
              : scanState === 'scanning'
              ? 'Verifying Face...'
              : 'Scan Face & Mark Attendance'}
          </span>
        </button>
      </main>
    </div>
  );
};
