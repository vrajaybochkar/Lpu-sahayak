import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  LocateFixed,
  LocateOff,
  Lock,
  LockOpen,
  Mic,
  Nfc,
  RefreshCw,
  Send,
  Speech,
  Volume2,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatFullISTStamp } from '../data/sahayakData';
import { RecognitionHandle, isSpeechRecognitionSupported, startSpeechRecognition } from '../utils/speech';
import { BilingualSubtitleBar } from './BilingualSubtitleBar';
import { ProofCameraModal } from './ProofCameraModal';

export const DutyTabScreen: React.FC = () => {
  const {
    workerProfile,
    workerSchedule,
    activeAssignedZone,
    gpsState,
    insideCampus,
    refreshLiveGps,
    toggleInsideCampus,
    currentLang,
    tasks,
    verifyTaskProof,
    toggleTaskDone,
    submitBolkeSikayat,
    speak,
  } = useCampus();

  const [liveStampIST, setLiveStampIST] = useState<string>(() => formatFullISTStamp());
  const [nfcModalIdx, setNfcModalIdx] = useState<number | null>(null);
  const [cameraModalIdx, setCameraModalIdx] = useState<number | null>(null);
  const [viewProofTaskIdx, setViewProofTaskIdx] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognitionMsg, setRecognitionMsg] = useState<string | null>(null);
  const [customIssueText, setCustomIssueText] = useState('');
  const [lastQuery, setLastQuery] = useState('"अपनी समस्या बोलकर बताएं"');
  const [lastReply, setLastReply] = useState('Speak or type an issue to send to your Hostel Warden.');

  const recognitionRef = useRef<RecognitionHandle | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveStampIST(formatFullISTStamp());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!workerProfile) return null;

  const primaryShiftTime = workerSchedule?.shiftTime || '06:00 AM - 02:00 PM IST';
  const primaryZone = activeAssignedZone || 'LPU Campus';

  const handleSpeakDuty = () => {
    speak(
      `नमस्ते ${workerProfile.name} जी, आज आपकी ड्यूटी ${primaryZone} में ${primaryShiftTime} तक है। कुल ${tasks.length} कार्य निर्धारित हैं।`,
      `Namaste ${workerProfile.name}, today your duty is at ${primaryZone} (${primaryShiftTime}) with ${tasks.length} checkpoints.`,
      currentLang.bcp47
    );
  };

  const handleToggleVoiceDrawer = () => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next) {
        const msg = `नमस्ते ${workerProfile.name} जी! अपनी समस्या बोलकर बताएं।`;
        setLastQuery(`"${workerProfile.role} · ${primaryZone}"`);
        setLastReply(`Active Shift: ${primaryShiftTime}`);
        speak(msg, `Namaste ${workerProfile.name}! Speak your issue aloud.`, currentLang.bcp47);
      } else {
        recognitionRef.current?.stop();
        setIsListening(false);
      }
      return next;
    });
  };

  const handleLiveVoiceDictation = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setRecognitionMsg('Voice dictation unavailable in this browser — type or tap a preset below.');
      return;
    }

    setRecognitionMsg(null);
    setIsListening(true);

    recognitionRef.current = startSpeechRecognition(
      currentLang.bcp47,
      (transcript) => {
        setIsListening(false);
        const ticket = submitBolkeSikayat({
          nativeText: transcript,
          englishText: `Voice Report (${currentLang.name}): ${transcript}`,
          languageName: currentLang.name.replace(' (Default)', ''),
          languageCode: currentLang.bcp47,
        });
        setLastQuery(`"${transcript}" [${currentLang.native}]`);
        setLastReply(`Ticket #${ticket.id} sent to Hostel Warden.`);
      },
      (err) => {
        setIsListening(false);
        setRecognitionMsg(err);
      },
      () => {
        setIsListening(false);
      }
    );
  };

  const handleSubmitCustomIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customIssueText.trim();
    if (!trimmed) return;
    const t = submitBolkeSikayat({
      nativeText: trimmed,
      englishText: trimmed,
      languageName: currentLang.name,
      languageCode: currentLang.bcp47,
    });
    setLastQuery(`"${trimmed}" [${currentLang.native}]`);
    setLastReply(`Ticket #${t.id} sent to Hostel Warden.`);
    setCustomIssueText('');
  };

  const activeNfcTask = nfcModalIdx !== null ? tasks[nfcModalIdx] : null;
  const activeCameraTask = cameraModalIdx !== null ? tasks[cameraModalIdx] : null;
  const viewingProofTask = viewProofTaskIdx !== null ? tasks[viewProofTaskIdx] : null;

  return (
    <div className="flex flex-col gap-3.5 pb-44">
      {/* Registered Worker Profile & Warden Shift Summary Card */}
      <section
        aria-label="Live IST duty shift"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            {workerProfile.referenceFaceUrl && (
              <img
                src={workerProfile.referenceFaceUrl}
                alt={workerProfile.name}
                className="w-11 h-11 rounded-full object-cover border-2 border-lpu-orange shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-bold text-light-primary tabular-nums">
                  {workerProfile.staffId}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-apricot-mist border border-lpu-orange/40 font-label text-[11px] font-bold text-light-on-surface">
                  {workerProfile.role}
                </span>
              </div>
              <h2 className="font-headline text-lg font-extrabold text-light-on-surface leading-tight mt-0.5 truncate">
                {workerProfile.name}
              </h2>
              <p className="font-label text-xs font-semibold text-light-on-surface-variant truncate">
                Zone: {primaryZone}
              </p>
              <p className="font-mono text-xs text-light-on-surface-variant tabular-nums mt-0.5">
                {primaryShiftTime}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpeakDuty}
            aria-label="Hear today's duty aloud"
            className="w-11 h-11 rounded-full bg-apricot-mist border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant text-xs font-mono font-semibold text-light-on-surface-variant tabular-nums gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <Clock className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
            <span className="truncate">{liveStampIST}</span>
          </span>
          <span className="shrink-0">
            {tasks.length} {tasks.length === 1 ? 'Task' : 'Tasks'}
          </span>
        </div>

        {/* Live GPS Geofence Status Strip */}
        <div
          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
            insideCampus
              ? 'bg-success-container/70 border-success/30 text-on-success-container'
              : 'bg-light-error-container border-light-error/30 text-light-on-error-container'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {insideCampus ? (
              <LocateFixed className="w-4 h-4 shrink-0" />
            ) : (
              <LocateOff className="w-4 h-4 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-label text-xs font-bold leading-tight truncate">
                {insideCampus ? 'GPS Verified · Inside LPU Campus' : 'GPS Not Verified (Outside Campus)'}
              </p>
              <p className="font-mono text-[10px] tabular-nums truncate">
                {gpsState.lat.toFixed(4)}° N, {gpsState.lng.toFixed(4)}° E ·{' '}
                {gpsState.distanceMeters.toLocaleString('en-IN')}m from Gate
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={refreshLiveGps}
              aria-label="Refresh live GPS"
              className="w-7 h-7 rounded-full bg-white text-light-on-surface border border-light-outline-variant flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={toggleInsideCampus}
              className="min-h-[28px] px-2 rounded-full bg-white text-light-on-surface border border-light-outline-variant font-label text-[10px] font-bold cursor-pointer"
            >
              Test GPS
            </button>
          </div>
        </div>
      </section>

      {/* Assigned Duty Checkpoints */}
      <section aria-label="Assigned duty checkpoints" className="flex flex-col gap-3">
        {tasks.map((task, idx) => {
            const canComplete = !task.needsTag || task.tagScanned;
            return (
              <article
                key={task.id}
                className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs"
              >
                <header className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        task.done ? 'text-on-success-container' : 'text-light-primary'
                      }`}
                    >
                      {task.code}
                    </span>
                    <h3 className="font-title text-base font-bold text-light-on-surface">
                      {task.title}
                    </h3>
                  </div>
                  {task.done ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed ✓</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-bold shrink-0">
                      Pending
                    </span>
                  )}
                </header>

                <p className="font-body text-xs text-light-on-surface-variant">{task.desc}</p>

                {(task.needsTag || task.needsPhoto) && !task.done && (
                  <div className="flex flex-wrap gap-2">
                    {task.needsTag && (
                      <button
                        type="button"
                        disabled={!insideCampus}
                        onClick={() => setNfcModalIdx(idx)}
                        className={`min-h-[42px] px-3 rounded-xl border border-light-outline-variant font-label text-xs font-bold inline-flex items-center gap-1.5 ${
                          !insideCampus
                            ? 'bg-light-surface-container-highest text-light-on-surface-variant cursor-not-allowed opacity-70'
                            : task.tagScanned
                            ? 'bg-success-container text-on-success-container cursor-pointer'
                            : 'bg-apricot-mist text-light-on-surface cursor-pointer'
                        }`}
                      >
                        {!insideCampus ? (
                          <Lock className="w-4 h-4" />
                        ) : task.tagScanned ? (
                          <BadgeCheck className="w-4 h-4" />
                        ) : (
                          <Nfc className="w-4 h-4" />
                        )}
                        <span>
                          {!insideCampus
                            ? 'GPS Required'
                            : task.tagScanned
                            ? 'NFC Verified'
                            : 'Scan NFC Tag'}
                        </span>
                      </button>
                    )}

                    {task.needsPhoto && (
                      <button
                        type="button"
                        disabled={!insideCampus}
                        onClick={() => setCameraModalIdx(idx)}
                        className={`min-h-[42px] px-3 rounded-xl border font-label text-xs font-bold inline-flex items-center gap-1.5 ${
                          !insideCampus
                            ? 'bg-light-surface-container-highest text-light-on-surface-variant border-light-outline-variant cursor-not-allowed opacity-70'
                            : 'bg-apricot-mist text-light-on-surface border-lpu-orange/60 active:scale-95 cursor-pointer'
                        }`}
                      >
                        {!insideCampus ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Camera className="w-4 h-4 text-lpu-orange" />
                        )}
                        <span>{!insideCampus ? 'GPS Required' : '📷 Capture Proof Photo'}</span>
                      </button>
                    )}
                  </div>
                )}

                {task.done && task.proofImageUrl && (
                  <button
                    type="button"
                    onClick={() => setViewProofTaskIdx(idx)}
                    className="w-full rounded-xl bg-light-surface-container-low border border-light-outline-variant p-2.5 flex items-center gap-3 text-left hover:bg-apricot-mist/50 active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <img
                      src={task.proofImageUrl}
                      alt={`Captured proof for ${task.code}`}
                      className="w-16 h-12 rounded-lg object-cover border border-light-outline-variant shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-xs font-extrabold text-light-primary inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>View Captured Proof</span>
                      </p>
                      <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums truncate mt-0.5">
                        {task.proofCapturedAtIST || 'Watermarked Geo-Time Proof'}
                      </p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canComplete && !task.done}
                  onClick={() => toggleTaskDone(idx)}
                  className={`min-h-[48px] w-full px-4 py-2 rounded-xl font-label text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    task.done
                      ? 'bg-success-container text-on-success-container cursor-pointer'
                      : canComplete
                      ? 'bg-light-primary text-white active:bg-terracotta cursor-pointer'
                      : 'bg-light-surface-container-highest text-light-on-surface-variant cursor-not-allowed'
                  }`}
                >
                  {task.done || canComplete ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>
                    {task.done ? 'Completed ✓' : canComplete ? task.btn : 'Scan NFC or Capture Photo'}
                  </span>
                </button>
              </article>
            );
          })}
        </section>

      {/* NFC Checkpoint Verification Modal */}
      {nfcModalIdx !== null && activeNfcTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proof-modal-title"
          className="fixed inset-0 bg-dark-surface-container-lowest/80 z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[380px] bg-white border-2 border-success rounded-2xl p-5 flex flex-col gap-3.5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <Nfc className="w-5 h-5" />
              </div>
              <div>
                <h3 id="proof-modal-title" className="font-title text-base font-bold text-light-on-surface">
                  NFC #LPU-{activeNfcTask.code.replace(/\s+/g, '')} Verified
                </h3>
                <p className="font-label text-xs font-bold text-success">
                  Physical Presence Confirmed
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-col gap-1 font-mono text-xs font-bold text-light-on-surface tabular-nums">
              <p>
                GPS: {gpsState.lat.toFixed(4)}° N, {gpsState.lng.toFixed(4)}° E (
                {gpsState.distanceMeters.toLocaleString('en-IN')}m)
              </p>
              <p>Time: {liveStampIST}</p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNfcModalIdx(null)}
                className="min-h-[48px] px-4 rounded-xl bg-light-surface-container text-light-on-surface font-label text-sm font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  verifyTaskProof(nfcModalIdx, 'tag');
                  setNfcModalIdx(null);
                }}
                className="min-h-[48px] flex-1 px-4 rounded-xl bg-success text-white font-label text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LockOpen className="w-4 h-4" />
                <span>Confirm &amp; Unlock</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Rear Camera + Watermarked Photo Proof Modal */}
      {cameraModalIdx !== null && activeCameraTask && (
        <ProofCameraModal
          task={activeCameraTask}
          worker={workerProfile}
          gpsState={gpsState}
          onClose={() => setCameraModalIdx(null)}
          onSubmitProof={(imageUrl, capturedAtIST) => {
            verifyTaskProof(cameraModalIdx, 'photo', {
              imageUrl,
              capturedAtIST,
              completeDuty: true,
            });
            setCameraModalIdx(null);
          }}
        />
      )}

      {/* Captured Watermarked Proof Lightbox Modal */}
      {viewProofTaskIdx !== null && viewingProofTask?.proofImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-proof-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewProofTaskIdx(null);
          }}
          className="fixed inset-0 bg-dark-surface-container-lowest/85 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] bg-white border-2 border-success rounded-3xl p-4 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold text-on-success-container uppercase">
                  VERIFIED PROOF · {viewingProofTask.code}
                </p>
                <h3 id="view-proof-title" className="font-title text-sm font-extrabold text-light-on-surface truncate">
                  {viewingProofTask.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewProofTaskIdx(null)}
                aria-label="Close proof viewer"
                className="w-9 h-9 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <img
              src={viewingProofTask.proofImageUrl}
              alt={`Captured proof for ${viewingProofTask.code}`}
              className="w-full rounded-2xl border border-light-outline-variant object-contain max-h-[60vh] bg-slate-950"
            />

            <button
              type="button"
              onClick={() => setViewProofTaskIdx(null)}
              className="min-h-[44px] w-full rounded-xl bg-light-surface-container text-light-on-surface font-label text-sm font-bold cursor-pointer"
            >
              Close Proof
            </button>
          </div>
        </div>
      )}

      {/* Floating Voice Assistant Orb + Subtitles */}
      <div className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 pointer-events-none flex flex-col gap-2 px-0">
        {drawerOpen && (
          <section
            aria-label="Bolke Sikayat voice assistant"
            className="mx-3 bg-white border-2 border-lpu-orange rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-2xl pointer-events-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Speech className="w-4 h-4 text-light-primary" />
                <p className="font-title text-sm font-bold text-light-on-surface">
                  Voice Assistant ({currentLang.native})
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleVoiceDrawer}
                aria-label="Close voice drawer"
                className="w-8 h-8 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-2.5 flex flex-col gap-1">
              <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                {lastQuery}
              </p>
              <p className="font-body text-xs text-light-on-surface">{lastReply}</p>
            </div>

            <button
              type="button"
              onClick={handleLiveVoiceDictation}
              className={`min-h-[42px] w-full px-3 rounded-xl font-label text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                isListening
                  ? 'bg-light-error text-white animate-pulse'
                  : 'bg-lpu-orange text-light-on-primary-container'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>
                {isListening
                  ? `Listening (${currentLang.native})... Tap to Stop`
                  : `Speak Issue in ${currentLang.native}`}
              </span>
            </button>

            {recognitionMsg && (
              <p className="text-[11px] text-warning font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{recognitionMsg}</span>
              </p>
            )}

            <form onSubmit={handleSubmitCustomIssue} className="flex gap-1.5">
              <input
                type="text"
                value={customIssueText}
                onChange={(e) => setCustomIssueText(e.target.value)}
                placeholder="Type issue for Warden..."
                className="min-h-[38px] flex-1 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest px-3 text-xs font-body text-light-on-surface"
              />
              <button
                type="submit"
                aria-label="Send complaint"
                className="min-h-[38px] px-3 rounded-xl bg-light-primary text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </section>
        )}

        <div className="flex items-end justify-between gap-2 px-3 pointer-events-auto">
          <div className="flex-1 min-w-0">
            <BilingualSubtitleBar />
          </div>
          <button
            type="button"
            onClick={handleToggleVoiceDrawer}
            aria-label="Talk to LPU Sahayak Voice Assistant"
            className={`w-14 h-14 rounded-full shrink-0 shadow-[0_0_20px_rgba(243,112,33,0.4)] border-2 border-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
              drawerOpen
                ? 'bg-light-error text-white'
                : 'bg-lpu-orange text-light-on-primary-container'
            }`}
          >
            <Mic className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
