import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  GraduationCap,
  Loader2,
  RotateCcw,
  ScanFace,
  UserCheck,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { LPU_HOSTELS, ONBOARDING_LANGUAGES, STAFF_ROLES } from '../data/sahayakData';
import { StaffRole, WorkerGender } from '../types/sahayak';
import {
  LiveEyeTrackingFrame,
  captureSquareCanvasFromVideo,
  detectLiveEyeOverlay,
  ensureFaceModelsLoaded,
  extractFaceAndEyeBiometricsFromSource,
  waitForVideoFrameReady,
} from '../utils/faceRecognition';

export const OnboardingScreen: React.FC = () => {
  const {
    workerProfile,
    showOnboardingSuccessId,
    registerWorkerProfile,
    completeOnboardingToDuty,
  } = useCampus();

  const [step, setStep] = useState<1 | 2>(1);
  const [hostel, setHostel] = useState<string>('BH-5');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<WorkerGender>('female');
  const [role, setRole] = useState<StaffRole>('Housekeeping Staff');
  const [preferredLangCode, setPreferredLangCode] = useState('hi');
  const [formError, setFormError] = useState('');

  // Step 2: Front Camera + Face & Eye Biometric Enrollment
  const [streamActive, setStreamActive] = useState(false);
  const [cameraMsg, setCameraMsg] = useState('Starting front camera...');
  const [modelsReady, setModelsReady] = useState(false);
  const [extractingFace, setExtractingFace] = useState(false);
  const [faceError, setFaceError] = useState('');
  const [capturedFaceUrl, setCapturedFaceUrl] = useState<string | null>(null);
  const [capturedEyeUrl, setCapturedEyeUrl] = useState<string | null>(null);
  const [faceDescriptor, setFaceDescriptor] = useState<number[] | null>(null);
  const [eyeGeometry, setEyeGeometry] = useState<number[] | null>(null);
  const [liveEyeFrame, setLiveEyeFrame] = useState<LiveEyeTrackingFrame | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
    setLiveEyeFrame(null);
  }, []);

  const startFrontCamera = useCallback(async () => {
    stopCamera();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraMsg('Front camera unavailable — allow camera access to enroll.');
      return;
    }

    setCameraMsg('Starting front camera...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      setStreamActive(true);
      setCameraMsg('');

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setStreamActive(false);
      setCameraMsg('Camera permission needed — allow camera access and tap Retry Camera.');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (step === 2 && !showOnboardingSuccessId) {
      ensureFaceModelsLoaded()
        .then(() => setModelsReady(true))
        .catch(() => setFaceError('Could not load face & eye recognition models. Please retry.'));
    }
  }, [showOnboardingSuccessId, step]);

  useEffect(() => {
    if (step === 2 && !capturedFaceUrl && !showOnboardingSuccessId) {
      startFrontCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [capturedFaceUrl, showOnboardingSuccessId, startFrontCamera, step, stopCamera]);

  // Attach stream to video element reliably whenever streamActive flips true
  useEffect(() => {
    if (streamActive && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [streamActive]);

  // Live eye tracking overlay loop while camera preview is running
  useEffect(() => {
    if (step !== 2 || !streamActive || !modelsReady || capturedFaceUrl) return;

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
  }, [capturedFaceUrl, modelsReady, step, streamActive]);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostel.trim()) {
      setFormError('Please select your Hostel / Block.');
      return;
    }
    if (!name.trim() || name.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    setFormError('');
    setStep(2);
  };

  const handleCaptureFaceFromVideo = async () => {
    const video = videoRef.current;
    if (!video || extractingFace) return;

    setFaceError('');
    setExtractingFace(true);

    try {
      const ready = await waitForVideoFrameReady(video, 3000);
      if (!ready) {
        setFaceError('Camera feed is still warming up. Please wait 1 second and tap Capture again.');
        setExtractingFace(false);
        return;
      }

      const canvas = captureSquareCanvasFromVideo(video, 360, true);
      if (!canvas) {
        setFaceError('Unable to read live video frame.');
        setExtractingFace(false);
        return;
      }

      const extracted = await extractFaceAndEyeBiometricsFromSource(canvas);
      if (!extracted) {
        setFaceError('No face detected. Center your face and both eyes in good lighting and tap Capture again.');
        setExtractingFace(false);
        return;
      }

      if (!extracted.eyesOpen) {
        setFaceError('Both eyes must be clearly visible and open. Look directly at the camera and retry.');
        setExtractingFace(false);
        return;
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setCapturedFaceUrl(dataUrl);
      setCapturedEyeUrl(extracted.eyeSnapshotUrl);
      setFaceDescriptor(extracted.descriptor);
      setEyeGeometry(extracted.eyeGeometry);
      stopCamera();
    } catch {
      setFaceError('Face & eye analysis failed. Please adjust lighting and retry.');
    } finally {
      setExtractingFace(false);
    }
  };

  const handleSaveOnboarding = () => {
    if (!capturedFaceUrl || !faceDescriptor) return;
    registerWorkerProfile({
      name: name.trim(),
      hostel,
      gender,
      role,
      preferredLangCode,
      referenceFaceUrl: capturedFaceUrl,
      eyeSnapshotUrl: capturedEyeUrl || undefined,
      faceDescriptor,
      eyeGeometry: eyeGeometry || undefined,
    });
  };

  // Step 3: Post-Registration Auto-Generated 9-Char Alphanumeric ID Card
  if (showOnboardingSuccessId && workerProfile) {
    return (
      <div className="min-h-screen flex flex-col gap-4 p-5 pb-28 bg-[#F8FAFC]">
        <header className="flex items-center gap-2.5 pt-1">
          <div className="w-10 h-10 rounded-xl bg-lpu-orange text-light-on-primary-container flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-title text-base font-extrabold text-light-on-surface leading-tight truncate">
              LPU Sahayak
            </h1>
            <p className="font-label text-[11px] font-semibold text-light-on-surface-variant truncate">
              Registration &amp; Biometric Setup Complete
            </p>
          </div>
        </header>

        <section
          aria-label="Auto-generated Employee ID"
          className="bg-white border-2 border-success rounded-3xl p-5 flex flex-col items-center text-center gap-4 shadow-sm"
        >
          <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <BadgeCheck className="w-8 h-8" />
          </div>

          <div>
            <p className="font-label text-xs font-bold text-on-success-container uppercase tracking-wide">
              Official LPU Worker ID Issued
            </p>
            <h2 className="font-title text-lg font-extrabold text-light-on-surface mt-1">
              Welcome, {workerProfile.name}
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
              {workerProfile.role} · {workerProfile.hostel}
            </p>
          </div>

          <div className="w-full rounded-2xl bg-slate-900 text-white p-4 border-2 border-lpu-orange flex flex-col items-center gap-1.5">
            <span className="font-label text-[11px] font-semibold text-orange-300 uppercase tracking-wider">
              Your 9-Character Employee ID
            </span>
            <p className="font-mono text-3xl font-extrabold tracking-[0.18em] text-white tabular-nums">
              {workerProfile.staffId}
            </p>
            <span className="font-mono text-[11px] text-slate-300">
              Hostel + {workerProfile.gender === 'female' ? 'W (Women)' : 'M (Men)'} + Initials + Seq ({workerProfile.sequenceNumber})
            </span>
          </div>

          <div className="flex items-center gap-3 w-full rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-3 text-left">
            <img
              src={workerProfile.referenceFaceUrl}
              alt={workerProfile.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-lpu-orange shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="font-title text-xs font-bold text-light-on-surface">
                Face + Eye Biometrics Saved
              </p>
              <p className="font-body text-[11px] text-light-on-surface-variant">
                Next step automatically verifies campus GPS with voice prompt, then scans your eyes &amp; face for login.
              </p>
            </div>
            {workerProfile.eyeSnapshotUrl && (
              <img
                src={workerProfile.eyeSnapshotUrl}
                alt="Enrolled eyes strip"
                className="w-16 h-6 rounded object-cover border border-success shrink-0"
              />
            )}
          </div>

          <button
            type="button"
            onClick={completeOnboardingToDuty}
            className="min-h-[54px] w-full rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer"
          >
            <span>Proceed to GPS &amp; Eye/Face Check-In</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col gap-4 p-5 pb-28 bg-[#F8FAFC]">
      {/* Worker App Header */}
      <header className="flex items-center gap-2.5 pt-1">
        <div className="w-10 h-10 rounded-xl bg-lpu-orange text-light-on-primary-container flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-title text-base font-extrabold text-light-on-surface leading-tight truncate">
            LPU Sahayak
          </h1>
          <p className="font-label text-[11px] font-semibold text-light-on-surface-variant truncate">
            Worker Registration &amp; Eye/Face Enrollment
          </p>
        </div>
      </header>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2">
        <div
          className={`rounded-xl px-3 py-2 border text-xs font-label font-bold flex items-center gap-2 ${
            step === 1
              ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
              : 'bg-success-container border-success/30 text-on-success-container'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white text-light-on-surface flex items-center justify-center font-mono text-[11px] font-extrabold">
            {step > 1 ? '✓' : '1'}
          </span>
          <span>Worker Details</span>
        </div>
        <div
          className={`rounded-xl px-3 py-2 border text-xs font-label font-bold flex items-center gap-2 ${
            step === 2
              ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
              : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white text-light-on-surface flex items-center justify-center font-mono text-[11px] font-extrabold">
            2
          </span>
          <span>Eye &amp; Face Scan</span>
        </div>
      </div>

      {step === 1 ? (
        <form
          onSubmit={handleNextStep}
          className="bg-white border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-3.5 shadow-xs"
        >
          <div>
            <h2 className="font-title text-base font-extrabold text-light-on-surface">
              Step 1 · Basic Worker Details
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
              Your 9-character Employee ID is generated automatically after eye &amp; face enrollment.
            </p>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold text-light-on-surface inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-lpu-orange" />
              <span>Which Hostel / Block are you working in? *</span>
            </span>
            <select
              value={hostel}
              onChange={(e) => setHostel(e.target.value)}
              className="min-h-[44px] rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm font-body font-semibold text-light-on-surface"
            >
              {LPU_HOSTELS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold text-light-on-surface">Full Name *</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Bochkar Vrajay Preetham"
              className="min-h-[44px] rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm font-body text-light-on-surface"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-bold text-light-on-surface">
              Gender (for official ID &amp; voice greetings) *
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGender('female')}
                className={`min-h-[44px] rounded-xl border-2 font-label text-sm font-bold cursor-pointer ${
                  gender === 'female'
                    ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
                    : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Female (W)
              </button>
              <button
                type="button"
                onClick={() => setGender('male')}
                className={`min-h-[44px] rounded-xl border-2 font-label text-sm font-bold cursor-pointer ${
                  gender === 'male'
                    ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
                    : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Male (M)
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold text-light-on-surface">
              Role / Department *
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="min-h-[44px] rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm font-body text-light-on-surface"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <span className="font-body text-[11px] text-light-on-surface-variant mt-0.5">
              Duty checkpoints and shift timings are assigned automatically for {hostel}.
            </span>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-bold text-light-on-surface">
              Preferred Voice Language
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {ONBOARDING_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setPreferredLangCode(lang.code)}
                  className={`min-h-[42px] px-2 rounded-xl border-2 text-center font-label text-xs font-bold cursor-pointer ${
                    preferredLangCode === lang.code
                      ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
                      : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span>{lang.native}</span>
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <p className="rounded-xl bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-xs font-bold">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[52px] w-full rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer mt-1"
          >
            <span>Next: Eye &amp; Face Enrollment</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      ) : (
        <section
          aria-label="Live eye and face enrollment scan"
          className="bg-white border border-light-outline-variant rounded-3xl p-5 flex flex-col gap-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-base font-extrabold text-light-on-surface">
                Step 2 · Eye &amp; Face Enrollment
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                {name} · {hostel} · {role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFaceError('');
                setCapturedFaceUrl(null);
                setCapturedEyeUrl(null);
                setFaceDescriptor(null);
                setEyeGeometry(null);
                setStep(1);
              }}
              className="min-h-[34px] px-2.5 rounded-xl bg-light-surface-container text-light-on-surface font-label text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {!modelsReady && (
            <div className="rounded-xl bg-apricot-mist border border-lpu-orange/40 px-3 py-2 flex items-center gap-2 text-xs font-label font-bold text-light-on-surface">
              <Loader2 className="w-4 h-4 animate-spin text-lpu-orange shrink-0" />
              <span>Loading biometric face &amp; eye landmark models...</span>
            </div>
          )}

          {/* Circular Front Camera Viewfinder with Live Eye Reticles */}
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="relative w-52 h-52 rounded-full border-4 border-dashed border-lpu-orange bg-light-inverse-surface overflow-hidden flex items-center justify-center">
              {capturedFaceUrl ? (
                <img
                  src={capturedFaceUrl}
                  alt="Registered biometric face snapshot"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  {streamActive && (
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
                    </>
                  )}
                  {!streamActive && (
                    <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-white">
                      <ScanFace className="w-12 h-12 text-lpu-orange" />
                      <p className="font-body text-xs text-slate-200">{cameraMsg}</p>
                    </div>
                  )}
                </>
              )}
            </div>

            {streamActive && !capturedFaceUrl && (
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
                      ? 'Both Eyes Locked · Ready to Capture'
                      : 'Open Both Eyes Clearly'
                    : 'Align Face & Eyes Inside Circle'}
                </span>
              </div>
            )}

            {faceError && (
              <div className="w-full rounded-xl bg-light-error-container text-light-on-error-container px-3 py-2.5 flex items-start gap-2 text-xs font-label font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{faceError}</span>
              </div>
            )}

            {!capturedFaceUrl ? (
              <div className="w-full flex flex-col gap-2">
                {streamActive ? (
                  <button
                    type="button"
                    disabled={extractingFace || !modelsReady}
                    onClick={handleCaptureFaceFromVideo}
                    className="min-h-[52px] w-full rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer disabled:opacity-60"
                  >
                    {extractingFace ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                    <span>
                      {extractingFace ? 'Capturing Eyes & Face...' : 'Capture Eyes & Face'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startFrontCamera}
                    className="min-h-[52px] w-full rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Retry Live Camera</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="w-full flex flex-col gap-2.5">
                {capturedEyeUrl && (
                  <div className="rounded-2xl bg-light-surface-container-low border border-success/40 p-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Eye className="w-4 h-4 text-success shrink-0" />
                      <div className="min-w-0">
                        <p className="font-label text-xs font-bold text-light-on-surface truncate">
                          Captured Eyes Biometric Strip
                        </p>
                        <p className="font-mono text-[10px] text-light-on-surface-variant truncate">
                          Left &amp; Right Eye Landmarks Locked
                        </p>
                      </div>
                    </div>
                    <img
                      src={capturedEyeUrl}
                      alt="Captured worker eyes strip"
                      className="w-24 h-8 rounded-lg object-cover border border-success shrink-0"
                    />
                  </div>
                )}

                <div className="rounded-xl bg-success-container text-on-success-container px-3 py-2 font-label text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Eyes &amp; 128-Float Face Biometrics Verified</span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedFaceUrl(null);
                      setCapturedEyeUrl(null);
                      setFaceDescriptor(null);
                      setEyeGeometry(null);
                      setFaceError('');
                    }}
                    className="min-h-[48px] px-4 rounded-xl bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveOnboarding}
                    className="min-h-[48px] flex-1 px-4 rounded-xl bg-success text-white font-label text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Complete Registration</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
