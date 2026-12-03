import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  GraduationCap,
  ImagePlus,
  RotateCcw,
  ScanFace,
  UserCheck,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { ONBOARDING_LANGUAGES, STAFF_ROLES } from '../data/sahayakData';
import { StaffRole, WorkerGender } from '../types/sahayak';

export const OnboardingScreen: React.FC = () => {
  const { registerWorkerProfile } = useCampus();

  const [step, setStep] = useState<1 | 2>(1);
  const [wardenCode, setWardenCode] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<WorkerGender>('female');
  const [role, setRole] = useState<StaffRole>('Housekeeping Staff');
  const [preferredLangCode, setPreferredLangCode] = useState('hi');
  const [formError, setFormError] = useState('');

  // Step 2: Front Camera Enrollment
  const [streamActive, setStreamActive] = useState(false);
  const [cameraMsg, setCameraMsg] = useState('Starting front camera...');
  const [capturedFaceUrl, setCapturedFaceUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
  }, []);

  const startFrontCamera = useCallback(async () => {
    stopCamera();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraMsg('Front camera unavailable — upload or capture photo below.');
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
      }, 80);
    } catch {
      setStreamActive(false);
      setCameraMsg('Camera access blocked — tap Capture / Upload Face Photo below.');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (step === 2 && !capturedFaceUrl) {
      startFrontCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [capturedFaceUrl, startFrontCamera, step, stopCamera]);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardenCode.trim()) {
      setFormError('Please enter the Warden-Issued Code (Employee ID).');
      return;
    }
    if (!name.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    setFormError('');
    setStep(2);
  };

  const handleCaptureFaceFromVideo = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return;

    const size = 360;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const sx = Math.floor((vw - side) / 2);
    const sy = Math.floor((vh - side) / 2);

    ctx.save();
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setCapturedFaceUrl(dataUrl);
    stopCamera();
  };

  const handleFallbackFaceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 360;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const side = Math.min(img.naturalWidth || size, img.naturalHeight || size);
        const sx = Math.floor(((img.naturalWidth || size) - side) / 2);
        const sy = Math.floor(((img.naturalHeight || size) - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        setCapturedFaceUrl(canvas.toDataURL('image/jpeg', 0.88));
        stopCamera();
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => URL.revokeObjectURL(objectUrl);
    img.src = objectUrl;
    e.target.value = '';
  };

  const handleSaveOnboarding = () => {
    if (!capturedFaceUrl) return;
    registerWorkerProfile({
      name: name.trim(),
      staffId: wardenCode.trim().toUpperCase(),
      gender,
      role,
      preferredLangCode,
      referenceFaceUrl: capturedFaceUrl,
    });
  };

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
            Worker Registration &amp; Face Enrollment
          </p>
        </div>
      </header>

      {/* Stepper Pill */}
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
          <span>Face Enrollment</span>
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
              One-time setup saved permanently on this device.
            </p>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold text-light-on-surface">
              Warden-Issued Code (Employee ID) *
            </span>
            <input
              type="text"
              value={wardenCode}
              onChange={(e) => setWardenCode(e.target.value)}
              placeholder="e.g., BH2-M1-104 or EMP-101"
              className="min-h-[44px] rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm font-mono uppercase text-light-on-surface"
            />
            <span className="font-body text-[11px] text-light-on-surface-variant mt-0.5">
              Acts as your Employee ID and automatically loads your assigned shift &amp; hostel/mess
              schedule.
            </span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold text-light-on-surface">Full Name *</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Gurpreet Kaur or Harbans Lal"
              className="min-h-[44px] rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm font-body text-light-on-surface"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-bold text-light-on-surface">
              Gender (for respectful voice greetings) *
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
                Female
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
                Male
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
              Your shift checkpoints and hostel/mess location load automatically from your Warden
              code.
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
            <span>Next: Live Face Enrollment</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      ) : (
        <section
          aria-label="Live face enrollment scan"
          className="bg-white border border-light-outline-variant rounded-3xl p-5 flex flex-col gap-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-base font-extrabold text-light-on-surface">
                Step 2 · Face Enrollment Scan
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                {name} · {wardenCode.toUpperCase()} · {role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[34px] px-2.5 rounded-xl bg-light-surface-container text-light-on-surface font-label text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {/* Circular Front Camera Viewfinder */}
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
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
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

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFallbackFaceUpload}
              className="hidden"
            />

            {!capturedFaceUrl ? (
              <div className="w-full flex flex-col gap-2">
                {streamActive && (
                  <button
                    type="button"
                    onClick={handleCaptureFaceFromVideo}
                    className="min-h-[52px] w-full rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Capture Reference Face</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`min-h-[44px] w-full rounded-xl border font-label text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                    streamActive
                      ? 'bg-light-surface-container border-light-outline-variant text-light-on-surface'
                      : 'bg-lpu-orange border-lpu-orange text-light-on-primary-container font-extrabold'
                  }`}
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {streamActive ? 'Or Use Device Camera / Upload Photo' : 'Capture / Upload Face Photo'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="w-full flex flex-col gap-2.5">
                <div className="rounded-xl bg-success-container text-on-success-container px-3 py-2 font-label text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Reference Face Snapshot Captured</span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCapturedFaceUrl(null)}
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
                    <span>Save &amp; Start Duty</span>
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
