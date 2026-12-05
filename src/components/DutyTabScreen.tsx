import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Mic,
  Nfc,
  Send,
  Speech,
  Volume2,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatFullISTStamp } from '../data/sahayakData';
import { translateIssueToHindiAndEnglish } from '../utils/issueTranslator';
import { RecognitionHandle, isSpeechRecognitionSupported, startSpeechRecognition } from '../utils/speech';
import { BilingualSubtitleBar } from './BilingualSubtitleBar';
import { ProofCameraModal } from './ProofCameraModal';

export const DutyTabScreen: React.FC = () => {
  const {
    workerProfile,
    workerSchedule,
    activeAssignedZone,
    gpsState,
    currentLang,
    tasks,
    verifyTaskProof,
    submitTaskForWardenApproval,
    voiceTickets,
    submitBolkeSikayat,
    studentComplaints,
    resolveStudentComplaint,
    setLiveSubtitle,
    speak,
  } = useCampus();

  const [liveStampIST, setLiveStampIST] = useState<string>(() => formatFullISTStamp());
  const [nfcModalIdx, setNfcModalIdx] = useState<number | null>(null);
  const [cameraModal, setCameraModal] = useState<{
    idx: number;
    phase: 'Before Work' | 'After Work';
  } | null>(null);
  const [viewProofModal, setViewProofModal] = useState<{
    title: string;
    code: string;
    phase: 'Before Work' | 'After Work';
    imageUrl: string;
  } | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognitionMsg, setRecognitionMsg] = useState<string | null>(null);
  const [customIssueText, setCustomIssueText] = useState('');
  const [liveHindiCaption, setLiveHindiCaption] = useState('"अपनी समस्या बोलकर बताएं"');
  const [liveEnglishCaption, setLiveEnglishCaption] = useState(
    'Speak or type your issue to send in Hindi & English to the Hostel Warden.'
  );

  const recognitionRef = useRef<RecognitionHandle | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const latestAudioUrlRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveStampIST(formatFullISTStamp());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!workerProfile) return null;

  const primaryShiftTime = workerSchedule?.shiftTime || '06:00 AM - 02:00 PM IST';
  const primaryZone = activeAssignedZone || workerProfile.hostel;

  const assignedComplaints = studentComplaints.filter(
    (c) =>
      c.status !== 'Pending Warden Review' &&
      (c.assignedHostel === workerProfile.hostel || c.assignedRole === workerProfile.role)
  );

  const myTickets = voiceTickets.filter((t) => t.workerId === workerProfile.staffId);

  const handleSpeakDuty = () => {
    speak(
      `नमस्ते ${workerProfile.name} जी, आज आपकी ड्यूटी ${primaryZone} में ${primaryShiftTime} तक है। कुल ${tasks.length} कार्य निर्धारित हैं।`,
      `Namaste ${workerProfile.name}, today your duty is at ${primaryZone} (${primaryShiftTime}) with ${tasks.length} checkpoints.`,
      currentLang.bcp47
    );
  };

  const stopAudioRecording = async (): Promise<string | undefined> => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return latestAudioUrlRef.current;

    return new Promise((resolve) => {
      recorder.onstop = () => {
        try {
          recorder.stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          if (blob.size > 0) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = typeof reader.result === 'string' ? reader.result : undefined;
              latestAudioUrlRef.current = res;
              resolve(res);
            };
            reader.readAsDataURL(blob);
          } else {
            resolve(undefined);
          }
        } catch {
          resolve(undefined);
        }
      };
      try {
        recorder.stop();
      } catch {
        resolve(undefined);
      }
    });
  };

  const startOptionalAudioCapture = async () => {
    audioChunksRef.current = [];
    latestAudioUrlRef.current = undefined;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
    } catch {
      // Optional audio recording skipped cleanly if mic busy
    }
  };

  const handleToggleVoiceDrawer = () => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next) {
        const hi = `नमस्ते ${workerProfile.name} जी! अपनी समस्या बोलकर बताएं।`;
        const en = `Namaste ${workerProfile.name}! Speak your issue aloud in ${currentLang.native}.`;
        setLiveHindiCaption(hi);
        setLiveEnglishCaption(en);
        speak(hi, en, currentLang.bcp47);
      } else {
        recognitionRef.current?.stop();
        stopAudioRecording();
        setIsListening(false);
      }
      return next;
    });
  };

  const handleLiveVoiceDictation = async () => {
    if (isListening) {
      recognitionRef.current?.stop();
      await stopAudioRecording();
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setRecognitionMsg('Voice dictation unavailable in this browser — type your issue below.');
      return;
    }

    setRecognitionMsg(null);
    setIsListening(true);
    await startOptionalAudioCapture();

    recognitionRef.current = startSpeechRecognition(
      currentLang.bcp47,
      async (finalTranscript) => {
        setIsListening(false);
        const audioUrl = await stopAudioRecording();
        const { hindiText, englishText } = translateIssueToHindiAndEnglish(
          finalTranscript,
          currentLang.code
        );
        setLiveHindiCaption(hindiText);
        setLiveEnglishCaption(englishText);

        const ticket = submitBolkeSikayat({
          nativeText: finalTranscript,
          hindiText,
          englishText,
          languageName: currentLang.name.replace(' (Default)', ''),
          languageCode: currentLang.bcp47,
          audioUrl,
        });

        speak(
          `शिकायत #${ticket.id} दर्ज हो गई। वार्डन को हिंदी और अंग्रेजी में भेज दी गई है।`,
          `Issue #${ticket.id} logged in Hindi & English for Warden review.`,
          currentLang.bcp47
        );
      },
      async (err) => {
        setIsListening(false);
        await stopAudioRecording();
        setRecognitionMsg(err);
      },
      () => {
        setIsListening(false);
      },
      (interimTranscript) => {
        const { hindiText, englishText } = translateIssueToHindiAndEnglish(
          interimTranscript,
          currentLang.code
        );
        setLiveHindiCaption(hindiText);
        setLiveEnglishCaption(englishText);
        setLiveSubtitle(hindiText, englishText, true);
      }
    );
  };

  const handleSubmitCustomIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customIssueText.trim();
    if (!trimmed) return;

    const { hindiText, englishText } = translateIssueToHindiAndEnglish(trimmed, currentLang.code);
    setLiveHindiCaption(hindiText);
    setLiveEnglishCaption(englishText);

    const ticket = submitBolkeSikayat({
      nativeText: trimmed,
      hindiText,
      englishText,
      languageName: currentLang.name,
      languageCode: currentLang.bcp47,
    });
    setCustomIssueText('');
    speak(
      `शिकायत #${ticket.id} वार्डन को भेज दी गई है।`,
      `Issue #${ticket.id} sent to Warden.`,
      currentLang.bcp47
    );
  };

  const activeNfcTask = nfcModalIdx !== null ? tasks[nfcModalIdx] : null;
  const activeCameraTask = cameraModal ? tasks[cameraModal.idx] : null;

  return (
    <div className="flex flex-col gap-3.5 pb-44">
      {/* Registered Worker Profile & Shift Summary Card */}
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
                <span className="font-mono text-xs font-extrabold text-light-primary tabular-nums">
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
                Hostel: {workerProfile.hostel} · {primaryZone}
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
      </section>

      {/* Assigned Duty Checkpoints (NFC + Before Work Photo + After Work Photo -> Warden Approval) */}
      <section aria-label="Assigned duty checkpoints" className="flex flex-col gap-3">
        {tasks.map((task, idx) => {
          const allThreeReady = task.tagScanned && task.beforePhotoProof && task.afterPhotoProof;
          const isSubmitted = task.approvalStatus === 'submitted';
          const isApproved = task.approvalStatus === 'approved';
          const isRejected = task.approvalStatus === 'rejected';

          return (
            <article
              key={task.id}
              className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
            >
              <header className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      isApproved ? 'text-on-success-container' : 'text-light-primary'
                    }`}
                  >
                    {task.code}
                  </span>
                  <h3 className="font-title text-base font-bold text-light-on-surface">
                    {task.title}
                  </h3>
                </div>

                {isApproved ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approved ✓</span>
                  </span>
                ) : isSubmitted ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-apricot-mist border border-lpu-orange/40 text-light-primary font-label text-[11px] font-bold shrink-0 text-right">
                    Submitted for Approval
                  </span>
                ) : isRejected ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-xs font-bold shrink-0">
                    Rejected
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-bold shrink-0">
                    Pending
                  </span>
                )}
              </header>

              <p className="font-body text-xs text-light-on-surface-variant">{task.desc}</p>

              {isRejected && task.wardenReviewNote && (
                <div className="rounded-xl bg-light-error-container/70 border border-light-error/30 px-3 py-2 text-xs font-label font-semibold text-light-on-error-container">
                  Warden Note: {task.wardenReviewNote}
                </div>
              )}

              {/* Mandatory 3-Step Proof Controls */}
              {!isApproved && (
                <div className="grid grid-cols-1 gap-2">
                  {/* Step 1: NFC Tag */}
                  <button
                    type="button"
                    onClick={() => setNfcModalIdx(idx)}
                    className={`min-h-[42px] px-3 rounded-xl border font-label text-xs font-bold inline-flex items-center justify-between gap-2 ${
                      task.tagScanned
                        ? 'bg-success-container text-on-success-container border-success/30 cursor-pointer'
                        : 'bg-apricot-mist text-light-on-surface border-lpu-orange/50 cursor-pointer'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {task.tagScanned ? (
                        <BadgeCheck className="w-4 h-4" />
                      ) : (
                        <Nfc className="w-4 h-4 text-lpu-orange" />
                      )}
                      <span>1. {task.tagScanned ? 'NFC Tag Verified ✓' : 'Scan NFC Tag'}</span>
                    </span>
                    {task.nfcVerifiedAtIST && (
                      <span className="font-mono text-[10px] opacity-80">Done</span>
                    )}
                  </button>

                  {/* Step 2 & 3: Before Work & After Work Photos */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCameraModal({ idx, phase: 'Before Work' })}
                      className={`min-h-[44px] px-2.5 rounded-xl border font-label text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        task.beforePhotoProof
                          ? 'bg-success-container text-on-success-container border-success/30 cursor-pointer'
                          : 'bg-apricot-mist text-light-on-surface border-lpu-orange/50 active:scale-95 cursor-pointer'
                      }`}
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>{task.beforePhotoProof ? 'Before Photo ✓' : '2. Before Work Photo'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCameraModal({ idx, phase: 'After Work' })}
                      className={`min-h-[44px] px-2.5 rounded-xl border font-label text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        task.afterPhotoProof
                          ? 'bg-success-container text-on-success-container border-success/30 cursor-pointer'
                          : 'bg-apricot-mist text-light-on-surface border-lpu-orange/50 active:scale-95 cursor-pointer'
                      }`}
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>{task.afterPhotoProof ? 'After Photo ✓' : '3. After Work Photo'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Captured Before & After Proof Thumbnails */}
              {(task.beforeProofImageUrl || task.afterProofImageUrl) && (
                <div className="grid grid-cols-2 gap-2">
                  {task.beforeProofImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setViewProofModal({
                          title: task.title,
                          code: task.code,
                          phase: 'Before Work',
                          imageUrl: task.beforeProofImageUrl!,
                        })
                      }
                      className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-2 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <img
                        src={task.beforeProofImageUrl}
                        alt="Before Work proof"
                        className="w-11 h-10 rounded-lg object-cover border border-light-outline-variant shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-[11px] font-extrabold text-light-primary inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 shrink-0" />
                          <span>Before</span>
                        </p>
                        <p className="font-mono text-[10px] text-light-on-surface-variant truncate">
                          View Photo
                        </p>
                      </div>
                    </button>
                  )}
                  {task.afterProofImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setViewProofModal({
                          title: task.title,
                          code: task.code,
                          phase: 'After Work',
                          imageUrl: task.afterProofImageUrl!,
                        })
                      }
                      className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-2 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <img
                        src={task.afterProofImageUrl}
                        alt="After Work proof"
                        className="w-11 h-10 rounded-lg object-cover border border-light-outline-variant shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-[11px] font-extrabold text-light-primary inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3 shrink-0" />
                          <span>After</span>
                        </p>
                        <p className="font-mono text-[10px] text-light-on-surface-variant truncate">
                          View Photo
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              )}

              {/* Task Approval Footer Action */}
              <button
                type="button"
                disabled={!allThreeReady || isSubmitted || isApproved}
                onClick={() => submitTaskForWardenApproval(idx)}
                className={`min-h-[46px] w-full px-4 py-2 rounded-xl font-label text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors ${
                  isApproved
                    ? 'bg-success-container text-on-success-container cursor-default'
                    : isSubmitted
                    ? 'bg-apricot-mist text-light-primary border border-lpu-orange/40 cursor-default'
                    : allThreeReady
                    ? 'bg-light-primary text-white active:scale-95 cursor-pointer'
                    : 'bg-light-surface-container-highest text-light-on-surface-variant cursor-not-allowed'
                }`}
              >
                {isApproved || isSubmitted || allThreeReady ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>
                  {isApproved
                    ? 'Approved by Warden ✓'
                    : isSubmitted
                    ? 'Submitted for Warden Approval'
                    : allThreeReady
                    ? 'Submit for Warden Approval'
                    : 'Complete NFC + Before & After Photos'}
                </span>
              </button>
            </article>
          );
        })}
      </section>

      {/* Warden-Assigned Student Complaints */}
      {assignedComplaints.length > 0 && (
        <section
          aria-label="Assigned student complaints"
          className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-lpu-orange" />
              <h3 className="font-title text-sm font-extrabold text-light-on-surface">
                Student Complaints Assigned by Warden ({assignedComplaints.length})
              </h3>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {assignedComplaints.map((c) => {
              const resolved = c.status === 'Resolved by Worker';
              return (
                <article
                  key={c.id}
                  className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold text-light-primary">
                        {c.id} · {c.hostel} ({c.roomOrArea})
                      </p>
                      <p className="font-title text-xs font-extrabold text-light-on-surface mt-0.5">
                        {c.studentName} ({c.studentRegNo})
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-[10px] font-bold shrink-0 ${
                        resolved
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <p className="font-body text-xs text-light-on-surface">{c.description}</p>
                  {c.wardenNote && (
                    <p className="font-label text-[11px] font-semibold text-light-primary">
                      Warden Note: {c.wardenNote}
                    </p>
                  )}

                  {!resolved && (
                    <button
                      type="button"
                      onClick={() => resolveStudentComplaint(c.id)}
                      className="min-h-[40px] w-full rounded-xl bg-success text-white font-label text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Student Issue Resolved ✓</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* My Voice Issues Status Tracker */}
      {myTickets.length > 0 && (
        <section
          aria-label="My reported voice issues"
          className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs"
        >
          <h3 className="font-title text-sm font-extrabold text-light-on-surface">
            My Reported Issues ({myTickets.length})
          </h3>
          {myTickets.slice(0, 5).map((t) => (
            <div
              key={t.id}
              className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-light-primary">
                  Ticket #{t.id} · {t.createdAtIST}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full font-label text-[10px] font-bold ${
                    t.status === 'Resolved'
                      ? 'bg-success-container text-on-success-container'
                      : t.status === 'In Progress' || t.status === 'Seen by Warden'
                      ? 'bg-apricot-mist text-light-primary'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {t.status}
                </span>
              </div>
              <p className="font-body text-xs text-light-on-surface">
                <strong className="text-light-primary">HI:</strong> {t.hindiText}
              </p>
              <p className="font-body text-xs text-light-on-surface-variant">
                <strong className="text-light-on-surface">EN:</strong> {t.englishText}
              </p>
            </div>
          ))}
        </section>
      )}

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
                <span>Confirm NFC Scan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Rear Camera + Watermarked Before/After Photo Proof Modal */}
      {cameraModal !== null && activeCameraTask && (
        <ProofCameraModal
          task={activeCameraTask}
          phase={cameraModal.phase}
          worker={workerProfile}
          gpsState={gpsState}
          onClose={() => setCameraModal(null)}
          onSubmitProof={(imageUrl, capturedAtIST) => {
            verifyTaskProof(
              cameraModal.idx,
              cameraModal.phase === 'Before Work' ? 'before_photo' : 'after_photo',
              { imageUrl, capturedAtIST }
            );
            setCameraModal(null);
          }}
        />
      )}

      {/* Captured Watermarked Proof Lightbox Modal */}
      {viewProofModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-proof-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewProofModal(null);
          }}
          className="fixed inset-0 bg-dark-surface-container-lowest/85 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] bg-white border-2 border-success rounded-3xl p-4 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold text-on-success-container uppercase">
                  {viewProofModal.phase.toUpperCase()} PROOF · {viewProofModal.code}
                </p>
                <h3 id="view-proof-title" className="font-title text-sm font-extrabold text-light-on-surface truncate">
                  {viewProofModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewProofModal(null)}
                aria-label="Close proof viewer"
                className="w-9 h-9 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <img
              src={viewProofModal.imageUrl}
              alt={`${viewProofModal.phase} proof`}
              className="w-full rounded-2xl border border-light-outline-variant object-contain max-h-[60vh] bg-slate-950"
            />

            <button
              type="button"
              onClick={() => setViewProofModal(null)}
              className="min-h-[44px] w-full rounded-xl bg-light-surface-container text-light-on-surface font-label text-sm font-bold cursor-pointer"
            >
              Close Proof
            </button>
          </div>
        </div>
      )}

      {/* Floating Voice Assistant Orb + Dual Hindi/English Captions */}
      <div className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 pointer-events-none flex flex-col gap-2 px-0">
        {drawerOpen && (
          <section
            aria-label="Native voice issue reporting"
            className="mx-3 bg-white border-2 border-lpu-orange rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-2xl pointer-events-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Speech className="w-4 h-4 text-light-primary" />
                <p className="font-title text-sm font-bold text-light-on-surface">
                  Report Issue ({currentLang.native})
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
              <p className="font-body text-xs text-light-on-surface">
                <strong className="text-light-primary">HI:</strong> {liveHindiCaption}
              </p>
              <p className="font-body text-xs text-light-on-surface-variant">
                <strong className="text-light-on-surface">EN:</strong> {liveEnglishCaption}
              </p>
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
                placeholder="Type issue in Hindi or English..."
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
