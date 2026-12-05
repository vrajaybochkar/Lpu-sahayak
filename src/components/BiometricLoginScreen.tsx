import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  LocateFixed,
  LocateOff,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  ScanFace,
  Video,
  VideoOff,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatFullISTStamp } from '../data/sahayakData';
import {
  FACE_MATCH_THRESHOLD,
  FaceAndEyeBiometrics,
  LiveEyeTrackingFrame,
  captureSquareCanvasFromVideo,
  compareFaceAndEyes,
  detectLiveEyeOverlay,
  ensureFaceModelsLoaded,
  extractFaceAndEyeBiometricsFromSource,
  waitForVideoFrameReady,
} from '../utils/faceRecognition';
import { BilingualSubtitleBar } from './BilingualSubtitleBar';

export const BiometricLoginScreen: React.FC = () => {
  const {
    workerProfile,
    activeAssignedZone,
    gpsState,
    gpsChecking,
    insideCampus,
    toggleInsideCampus,
    runAutoGpsCheck,
    completeBiometricLogin,
    logoutToRegistration,
    sessionLockNotice,
    clearSessionLockNotice,
  } = useCampus();

  const [liveISTStamp, setLiveISTStamp] = useState<string>(() => formatFullISTStamp());
  const [modelsReady, setModelsReady] = useState(false);
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'matched' | 'rejected'>('idle');
  const [scanFeedback, setScanFeedback] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [mapInteractive, setMapInteractive] = useState(false);
  const [liveEyeFrame, setLiveEyeFrame] = useState<LiveEyeTrackingFrame | null>(null);
  const [capturedLiveEyeUrl, setCapturedLiveEyeUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoCameraTriedRef = useRef<boolean>(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setLiveEyeFrame(null);
  }, []);

  const startCameraStream = useCallback(async (): Promise<boolean> => {
    if (!insideCampus) return false;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    if (streamRef.current) {
      setCameraActive(true);
      return true;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      // Wait briefly for React to mount <video> and attach stream
      await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
        await waitForVideoFrameReady(videoRef.current, 3500);
      }
      return true;
    } catch {
      setCameraActive(false);
      return false;
    }
  }, [insideCampus]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveISTStamp(formatFullISTStamp());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const autoGpsTriggeredRef = useRef<boolean>(false);

  useEffect(() => {
    ensureFaceModelsLoaded()
      .then(() => setModelsReady(true))
      .catch(() => {});
    if (!autoGpsTriggeredRef.current) {
      autoGpsTriggeredRef.current = true;
      runAutoGpsCheck();
    }
    return () => {
      stopCameraStream();
    };
  }, [runAutoGpsCheck, stopCameraStream]);

  // Attach stream to video element whenever mounted
  useEffect(() => {
    if (cameraActive && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  // Lock & stop camera if GPS moves outside campus; auto-open camera once GPS is verified
  useEffect(() => {
    if (!insideCampus) {
      stopCameraStream();
      autoCameraTriedRef.current = false;
      setScanState('idle');
      setScanFeedback('');
      setCapturedLiveEyeUrl(null);
      return;
    }

    if (insideCampus && !gpsChecking && !cameraActive && !autoCameraTriedRef.current) {
      autoCameraTriedRef.current = true;
      startCameraStream();
    }
  }, [cameraActive, gpsChecking, insideCampus, startCameraStream, stopCameraStream]);

  // Live eye reticle tracking overlay while camera is active
  useEffect(() => {
    if (!insideCampus || !cameraActive || !modelsReady || scanState === 'matched') return;

    let cancelled = false;
    const drawOverlay = (frame: LiveEyeTrackingFrame | null) => {
      const canvas = overlayCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!frame) return;

      const color = frame.eyesOpen ? '#10B981' : '#F59E0B';
      const drawBox = (box: { x: number; y: number; w: number; h: number }, label: string) => {
        const rx = box.x * canvas.width;
        const ry = box.y * canvas.height;
        const rw = box.w * canvas.width;
        const rh = box.h * canvas.height;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.fillStyle = color;
        ctx.font = 'bold 9px monospace';
        ctx.fillText(label, rx, Math.max(10, ry - 3));
      };

      drawBox(frame.leftEyeBox, 'L-EYE');
      drawBox(frame.rightEyeBox, 'R-EYE');
    };

    const tick = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        try {
          const frame = await detectLiveEyeOverlay(video, true);
          if (!cancelled) {
            setLiveEyeFrame(frame);
            drawOverlay(frame);
          }
        } catch {
          // ignore transient frame error
        }
      }
    };

    const intervalId = window.setInterval(tick, 450);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [cameraActive, insideCampus, modelsReady, scanState]);

  const toggleLiveCamera = async () => {
    if (!insideCampus) return;
    if (cameraActive) {
      stopCameraStream();
      return;
    }
    await startCameraStream();
  };

  const evaluateBiometricsAndLogin = (
    live: FaceAndEyeBiometrics,
    snapshotUrl?: string
  ) => {
    if (!workerProfile) return;

    if (!live.eyesOpen) {
      setScanState('rejected');
      setCapturedLiveEyeUrl(live.eyeSnapshotUrl || null);
      setScanFeedback('Keep both eyes open and look directly at the camera to log in.');
      return;
    }

    const savedDescriptor = workerProfile.faceDescriptor || [];
    if (!savedDescriptor.length) {
      setScanState('rejected');
      setScanFeedback('No reference biometric profile found. Please Logout & re-enroll your eyes & face.');
      return;
    }

    const result = compareFaceAndEyes(savedDescriptor, workerProfile.eyeGeometry, live);
    setCapturedLiveEyeUrl(live.eyeSnapshotUrl || null);

    if (!result.eyeMatched) {
      setScanState('rejected');
      setScanFeedback(
        `Eye biometric verification failed (${result.eyeMatchScore}% match). Align both eyes inside the circle and retry.`
      );
      return;
    }

    if (!result.faceMatched) {
      setScanState('rejected');
      setScanFeedback(
        `Face & eye mismatch! Access Denied for ${workerProfile.name} (Distance ${result.distance.toFixed(
          2
        )} ≥ ${FACE_MATCH_THRESHOLD}).`
      );
      return;
    }

    setScanState('matched');
    setScanFeedback(
      `Eyes (${result.eyeMatchScore}%) & Face Matched (Distance ${result.distance.toFixed(2)})`
    );
    window.setTimeout(() => {
      stopCameraStream();
      setScanState('idle');
      setScanFeedback('');
      completeBiometricLogin(snapshotUrl);
    }, 700);
  };

  const handleFaceScan = async () => {
    if (!insideCampus || scanState === 'scanning' || !workerProfile) return;

    setScanState('scanning');
    setScanFeedback('');
    setCapturedLiveEyeUrl(null);

    let camOk = cameraActive;
    if (!camOk) {
      camOk = await startCameraStream();
    }

    const video = videoRef.current;
    const ready = camOk && video ? await waitForVideoFrameReady(video, 3500) : false;

    if (!ready || !video) {
      setScanState('rejected');
      setScanFeedback(
        'Live camera unavailable. Allow camera access and tap "Enable Live Camera" to scan your eyes & face.'
      );
      return;
    }

    try {
      await ensureFaceModelsLoaded();
      const canvas = captureSquareCanvasFromVideo(video, 360, true);
      if (!canvas) {
        setScanState('rejected');
        setScanFeedback('Unable to capture camera frame. Please retry.');
        return;
      }

      const snapshotUrl = canvas.toDataURL('image/jpeg', 0.88);
      const extracted = await extractFaceAndEyeBiometricsFromSource(canvas);

      if (!extracted) {
        setScanState('rejected');
        setScanFeedback('Face & eyes not detected clearly. Look straight into the camera and retry.');
        return;
      }

      evaluateBiometricsAndLogin(extracted, snapshotUrl);
    } catch {
      setScanState('rejected');
      setScanFeedback('Eye & face biometric verification failed. Check lighting and retry.');
    }
  };

  if (!workerProfile) return null;

  const mapEmbedUrl = `https://maps.google.com/maps?q=${gpsState.lat.toFixed(6)},${gpsState.lng.toFixed(
    6
  )}&z=16&output=embed`;

  const distanceDisplay =
    gpsState.distanceMeters >= 1000
      ? `${(gpsState.distanceMeters / 1000).toFixed(1)} km`
      : `${gpsState.distanceMeters.toLocaleString('en-IN')}m`;

  return (
    <div className="min-h-screen flex flex-col gap-4 p-5 pb-28 bg-[#F8FAFC]">
      {/* App Header + Logout */}
      <header className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-lpu-orange text-light-on-primary-container flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-title text-lg font-extrabold text-light-on-surface leading-tight truncate">
                LPU Sahayak
              </h1>
              <p className="font-label text-xs font-semibold text-light-on-surface-variant truncate">
                GPS + Eye &amp; Face Check-In
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutToRegistration}
            className="min-h-[36px] px-3 rounded-xl bg-light-error-container text-light-on-error-container font-label text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Hostel</span>
          </button>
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
                  : `Hostel: ${workerProfile.hostel}`}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container font-mono text-[10px] font-bold text-light-on-surface tabular-nums shrink-0">
            <Clock className="w-3 h-3 text-lpu-orange shrink-0" />
            <span>{liveISTStamp.split(',')[1]?.trim() || liveISTStamp}</span>
          </div>
        </div>
      </header>

      {/* Session Closed / Checked Out Notice */}
      {sessionLockNotice && (
        <div className="rounded-2xl bg-apricot-mist border border-lpu-orange/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-label font-bold text-light-on-surface">
          <span>{sessionLockNotice}</span>
          <button
            type="button"
            onClick={clearSessionLockNotice}
            className="px-2 py-0.5 rounded-full bg-white border border-light-outline-variant text-[11px] font-bold cursor-pointer shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Bilingual Live GPS & Attendance Voice Banner */}
      <BilingualSubtitleBar />

      {/* Live GPS Geofence + Interactive Google Maps Embed */}
      <main className="flex flex-col gap-4">
        <section
          aria-label="Campus GPS verification and live map"
          className="bg-white border border-light-outline-variant rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs"
        >
          <div
            className={`${
              gpsChecking
                ? 'bg-warning-container text-on-warning-container border-warning/30'
                : insideCampus
                ? 'bg-success-container text-on-success-container border-success/30'
                : 'bg-light-error-container text-light-on-error-container border-light-error/30'
            } border rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {insideCampus && !gpsChecking ? (
                <LocateFixed className="w-5 h-5 shrink-0" />
              ) : (
                <LocateOff className="w-5 h-5 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-label text-sm font-bold leading-tight">
                  {gpsChecking
                    ? 'Checking GPS Location...'
                    : insideCampus
                    ? 'Inside LPU Campus'
                    : 'GPS Not Verified'}
                </p>
                <p className="font-mono text-[11px] tabular-nums truncate">
                  {gpsState.lat.toFixed(4)}° N, {gpsState.lng.toFixed(4)}° E · {distanceDisplay} from
                  Main Gate
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => runAutoGpsCheck(true)}
                disabled={gpsChecking}
                aria-label="Re-check live GPS coordinates"
                className="w-8 h-8 rounded-full bg-white text-light-on-surface border border-light-outline-variant flex items-center justify-center active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${gpsChecking ? 'animate-spin' : ''}`} />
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
                    : 'LPU Campus Verified'}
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

        {/* Circular Eye & Face Camera Scanner */}
        <section
          aria-label="Eye and face camera scanner"
          className="bg-white border border-light-outline-variant rounded-3xl p-5 flex flex-col items-center justify-center gap-3.5 shadow-xs"
        >
          <div
            className={`relative w-52 h-52 rounded-full border-4 border-dashed ${
              !insideCampus || scanState === 'rejected'
                ? 'border-light-error opacity-90'
                : scanState === 'matched'
                ? 'border-success'
                : 'border-lpu-orange'
            } bg-light-inverse-surface flex items-center justify-center overflow-hidden`}
          >
            {cameraActive && insideCampus ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <canvas
                  ref={overlayCanvasRef}
                  width={208}
                  height={208}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
                <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900/80 text-white font-mono text-[10px] font-bold tabular-nums">
                    {scanState === 'scanning'
                      ? 'SCANNING EYES & FACE...'
                      : scanState === 'matched'
                      ? `${workerProfile.staffId} · VERIFIED`
                      : liveEyeFrame?.eyesOpen
                      ? 'EYES LOCKED · READY'
                      : 'ALIGN BOTH EYES'}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-center p-4">
                {!insideCampus ? (
                  <Lock className="w-11 h-11 text-light-error" />
                ) : (
                  <ScanFace
                    className={`w-12 h-12 ${
                      scanState === 'rejected' ? 'text-light-error' : 'text-lpu-orange'
                    } ${scanState === 'scanning' ? 'animate-pulse' : ''}`}
                  />
                )}
                <span className="px-3 py-1 rounded-full bg-dark-surface-container-high text-dark-on-surface font-mono text-[11px] font-bold tabular-nums">
                  {gpsChecking
                    ? 'CHECKING GPS...'
                    : !insideCampus
                    ? 'GPS LOCKED'
                    : scanState === 'scanning'
                    ? 'SCANNING EYES...'
                    : scanState === 'matched'
                    ? `${workerProfile.staffId} · VERIFIED`
                    : scanState === 'rejected'
                    ? 'EYE/FACE MISMATCH'
                    : 'READY · EYE CHECK-IN'}
                </span>
              </div>
            )}
          </div>

          {insideCampus && cameraActive && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold ${
                liveEyeFrame?.eyesOpen
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-surface-container text-light-on-surface-variant'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {liveEyeFrame
                  ? liveEyeFrame.eyesOpen
                    ? 'Both Eyes Detected & Open'
                    : 'Keep Both Eyes Open Clearly'
                  : 'Looking for Eyes & Face...'}
              </span>
            </div>
          )}

          {/* Enrolled vs Live Eye Strip Comparison */}
          {(workerProfile.eyeSnapshotUrl || capturedLiveEyeUrl) && (
            <div className="w-full rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-2.5 flex items-center justify-around gap-2">
              {workerProfile.eyeSnapshotUrl && (
                <div className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[10px] font-bold text-light-on-surface-variant">
                    Enrolled Eyes
                  </span>
                  <img
                    src={workerProfile.eyeSnapshotUrl}
                    alt="Enrolled eyes strip"
                    className="w-24 h-8 rounded object-cover border border-lpu-orange"
                  />
                </div>
              )}
              {capturedLiveEyeUrl && (
                <div className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[10px] font-bold text-light-on-surface-variant">
                    Live Scanned Eyes
                  </span>
                  <img
                    src={capturedLiveEyeUrl}
                    alt="Live scanned eyes strip"
                    className={`w-24 h-8 rounded object-cover border ${
                      scanState === 'matched' ? 'border-success' : 'border-light-error'
                    }`}
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={!insideCampus || gpsChecking}
              onClick={toggleLiveCamera}
              className={`min-h-[36px] px-3.5 rounded-full border font-label text-xs font-semibold inline-flex items-center gap-1.5 ${
                insideCampus && !gpsChecking
                  ? 'bg-light-surface-container text-light-on-surface border-light-outline-variant cursor-pointer'
                  : 'bg-light-surface-container-highest text-light-on-surface-variant border-light-outline-variant opacity-60 cursor-not-allowed'
              }`}
            >
              {cameraActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              <span>
                {gpsChecking
                  ? 'Checking GPS...'
                  : !insideCampus
                  ? 'Camera Locked (Verify GPS)'
                  : cameraActive
                  ? 'Stop Camera'
                  : 'Enable Live Camera'}
              </span>
            </button>
          </div>

          {scanFeedback && (
            <div
              className={`w-full rounded-xl px-3 py-2.5 flex items-start gap-2 text-xs font-label font-bold ${
                scanState === 'rejected'
                  ? 'bg-light-error-container text-light-on-error-container border border-light-error/40'
                  : 'bg-success-container text-on-success-container border border-success/30'
              }`}
            >
              {scanState === 'matched' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{scanFeedback}</span>
            </div>
          )}

          <div className="text-center">
            <h2 className="font-title text-lg font-extrabold text-light-on-surface">
              {gpsChecking
                ? 'Verifying Campus GPS...'
                : !insideCampus
                ? 'Scanning Not Allowed'
                : scanState === 'scanning'
                ? 'आँखें और चेहरा सत्यापित हो रहा है...'
                : scanState === 'matched'
                ? `${workerProfile.staffId} · ${workerProfile.name}`
                : scanState === 'rejected'
                ? 'Eye & Face Verification Failed'
                : `Welcome Back, ${workerProfile.name}`}
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant mt-1">
              {gpsChecking
                ? 'Automatically verifying your GPS before enabling eye & face scan...'
                : !insideCampus
                ? 'Verify campus GPS first to unlock eye & face check-in.'
                : scanState === 'matched'
                ? 'Eyes & Face Verified · Opening Today’s Duty...'
                : 'Captures your eyes & 128-point face landmarks to log in'}
            </p>
          </div>
        </section>

        {/* Single Primary CTA */}
        <button
          type="button"
          onClick={handleFaceScan}
          disabled={!insideCampus || gpsChecking || scanState === 'scanning'}
          className={`min-h-[56px] w-full px-5 py-3.5 rounded-2xl font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-transform duration-100 ${
            insideCampus && !gpsChecking
              ? 'bg-lpu-orange text-light-on-primary-container active:bg-terracotta active:scale-95 cursor-pointer'
              : 'bg-light-surface-container-highest text-light-on-surface-variant border border-light-outline-variant opacity-75 cursor-not-allowed'
          }`}
        >
          {insideCampus && !gpsChecking ? <Camera className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          <span>
            {gpsChecking
              ? 'Checking GPS Location...'
              : !insideCampus
              ? 'GPS Required to Scan'
              : scanState === 'scanning'
              ? 'Scanning Eyes & Face...'
              : 'Scan Eyes & Face to Login'}
          </span>
        </button>
      </main>
    </div>
  );
};
