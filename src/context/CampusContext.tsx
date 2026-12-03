import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INDIAN_LANGUAGES,
  LPU_CAMPUS_RADIUS_METERS,
  LPU_MAIN_GATE,
  LPU_OUTSIDE_DEMO_COORDS,
  SUPERVISOR_ALERT_TEMPLATES,
  buildPersonalizedWorkerGreeting,
  buildProofCompletedSpeech,
  calculateDistanceMeters,
  createInitialAttendanceCalendar,
  createInitialFeedbackEntries,
  createInitialHappenings,
  createInitialLeaveRequests,
  createInitialSupervisorAlerts,
  formatFullISTStamp,
  formatISTTime,
} from '../data/sahayakData';
import {
  FEMALE_WORKERS_POOL,
  MALE_WORKERS_POOL,
  STAFF_WORKERS_DATABASE,
  getWorkerByUid,
} from '../data/workersDatabase';
import {
  AppView,
  AttendanceDay,
  BottomTab,
  CampusHappening,
  DrawerRoute,
  FeedbackEntry,
  GpsLocationState,
  IndianLanguage,
  LeaveRequestItem,
  StaffWorkerRecord,
  SubtitleState,
  SupervisorAlert,
  TaskItem,
  VoiceTicket,
  WorkerGender,
} from '../types/sahayak';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { playNotificationChime, speakWithWebSpeech } from '../utils/speech';

const SESSION_WORKER_KEY = 'lpu_sahayak_active_worker_uid';
const SESSION_ATTENDANCE_TIME_KEY = 'lpu_sahayak_attendance_ist';
const SESSION_MALE_CURSOR_KEY = 'lpu_sahayak_male_cursor';
const SESSION_FEMALE_CURSOR_KEY = 'lpu_sahayak_female_cursor';

function readCursor(key: string): number {
  try {
    const raw = sessionStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSessionValue(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

interface CampusContextValue {
  // Navigation State (Strict 1-Job-Per-Screen Isolation)
  isLoggedIn: boolean;
  activeView: AppView;
  lastBottomTab: BottomTab;
  setBottomTab: (tab: BottomTab) => void;
  openDrawerRoute: (route: DrawerRoute) => void;
  goBackFromDrawerRoute: () => void;
  isMenuDrawerOpen: boolean;
  setIsMenuDrawerOpen: (open: boolean) => void;
  isNotifDrawerOpen: boolean;
  setIsNotifDrawerOpen: (open: boolean) => void;

  // Worker Identity, Gender-Aware Biometric Login & Live GPS
  worker: StaffWorkerRecord;
  gpsState: GpsLocationState;
  insideCampus: boolean;
  toggleInsideCampus: () => void;
  refreshLiveGps: () => void;
  attendanceTimeIST: string;
  matchWorkerByGender: (gender: WorkerGender) => StaffWorkerRecord;
  completeBiometricLogin: (matchedWorker?: StaffWorkerRecord) => void;
  logout: () => void;

  // Voice, Language & App Settings
  currentLang: IndianLanguage;
  selectLanguage: (code: string) => void;
  speechSpeed: number;
  setSpeechSpeed: (speed: number) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  isOffline: boolean;
  browserOnline: boolean;
  offlineQueueCount: number;
  toggleOfflineMode: () => void;
  subtitle: SubtitleState;
  speak: (nativeText: string, englishText?: string, bcp47Override?: string) => void;

  // Tab 1: Duty Checkpoints & Voice Tickets
  tasks: TaskItem[];
  verifyTaskProof: (
    taskIdx: number,
    mode: 'tag' | 'photo',
    payload?: { imageUrl?: string; capturedAtIST?: string; completeDuty?: boolean }
  ) => void;
  toggleTaskDone: (taskIdx: number) => void;
  submitBolkeSikayat: (params: {
    nativeText: string;
    englishText: string;
    languageName: string;
    languageCode: string;
  }) => VoiceTicket;

  // Tab 2: Attendance & Leaves
  attendanceDays: AttendanceDay[];
  paidLeaveBalance: number;
  sickLeaveBalance: number;
  leaveRequests: LeaveRequestItem[];
  requestVoiceLeave: (type: 'Paid Leave' | 'Sick Leave', reason: string) => void;

  // Tab 4: Happenings
  happenings: CampusHappening[];
  toggleHappeningAck: (id: string) => void;

  // Drawer 1: Shift Handover & Relief
  reliefRequested: boolean;
  reliefHandoverConfirmed: boolean;
  reliefEtaText: string;
  requestRelief: () => void;
  confirmHandover: () => void;

  // Drawer 2: Feedback & Ratings
  feedbackEntries: FeedbackEntry[];
  submitWorkerFeedback: (rating: number, comment: string) => void;

  // Push Notifications (Supervisor Alerts)
  alerts: SupervisorAlert[];
  unreadAlertCount: number;
  activeToastAlert: SupervisorAlert | null;
  triggerPushAlert: () => void;
  dismissToastAlert: () => void;
  replayAlertVoice: (alert: SupervisorAlert) => void;
  markAllAlertsRead: () => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export const CampusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const browserOnline = useOnlineStatus();

  const initialStoredWorker = useMemo(() => {
    try {
      const uid = sessionStorage.getItem(SESSION_WORKER_KEY);
      return getWorkerByUid(uid) || STAFF_WORKERS_DATABASE[0];
    } catch {
      return STAFF_WORKERS_DATABASE[0];
    }
  }, []);

  const initialAttendanceTime = useMemo(() => {
    try {
      return sessionStorage.getItem(SESSION_ATTENDANCE_TIME_KEY) || '';
    } catch {
      return '';
    }
  }, []);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<AppView>('duty');
  const [lastBottomTab, setLastBottomTab] = useState<BottomTab>('duty');
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState<boolean>(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState<boolean>(false);

  const [worker, setWorker] = useState<StaffWorkerRecord>(initialStoredWorker);
  const [attendanceTimeIST, setAttendanceTimeIST] = useState<string>(initialAttendanceTime);

  const maleCursorRef = useRef<number>(readCursor(SESSION_MALE_CURSOR_KEY));
  const femaleCursorRef = useRef<number>(readCursor(SESSION_FEMALE_CURSOR_KEY));

  // Real Live GPS + Geofence Verification
  const [demoOverrideMode, setDemoOverrideMode] = useState<'none' | 'inside' | 'outside'>('none');
  const demoOverrideRef = useRef<'none' | 'inside' | 'outside'>('none');
  useEffect(() => {
    demoOverrideRef.current = demoOverrideMode;
  }, [demoOverrideMode]);

  const [gpsState, setGpsState] = useState<GpsLocationState>(() => ({
    lat: LPU_MAIN_GATE.lat,
    lng: LPU_MAIN_GATE.lng,
    distanceMeters: 0,
    accuracyMeters: 18,
    source: 'campus-fallback',
    permissionStatus: 'prompt',
    verified: true,
    lastCheckedIST: formatFullISTStamp(),
  }));

  const insideCampus = gpsState.verified;

  const [currentLang, setCurrentLang] = useState<IndianLanguage>(INDIAN_LANGUAGES[0]);
  const [speechSpeed, setSpeechSpeed] = useState<number>(0.96);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [manualOffline, setManualOffline] = useState<boolean>(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const isOffline = manualOffline || !browserOnline;

  const [subtitle, setSubtitle] = useState<SubtitleState>(() => ({
    nativeText: `नमस्ते ${initialStoredWorker.name} जी! आज आपकी ड्यूटी ${initialStoredWorker.assignedZone} पर है।`,
    englishText: `Namaste ${initialStoredWorker.name}! Today your duty is at ${initialStoredWorker.assignedZone}.`,
    langBcp47: 'hi-IN',
    isSpeaking: false,
  }));

  const [tasks, setTasks] = useState<TaskItem[]>(() => initialStoredWorker.tasks);
  const [nextTicketId, setNextTicketId] = useState<number>(412);

  // Tab 2: Attendance & Leaves
  const [attendanceDays] = useState<AttendanceDay[]>(() => createInitialAttendanceCalendar());
  const [paidLeaveBalance, setPaidLeaveBalance] = useState<number>(
    initialStoredWorker.leavesLeft.paid
  );
  const [sickLeaveBalance, setSickLeaveBalance] = useState<number>(
    initialStoredWorker.leavesLeft.sick
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestItem[]>(() =>
    createInitialLeaveRequests()
  );

  // Tab 4: Happenings
  const [happenings, setHappenings] = useState<CampusHappening[]>(() => createInitialHappenings());

  // Drawer 1: Shift Relief
  const [reliefRequested, setReliefRequested] = useState<boolean>(false);
  const [reliefHandoverConfirmed, setReliefHandoverConfirmed] = useState<boolean>(false);
  const [reliefEtaText, setReliefEtaText] = useState<string>(
    `${initialStoredWorker.buddyName} · ${initialStoredWorker.buddyDistance}`
  );

  // Drawer 2: Feedback
  const [feedbackEntries, setFeedbackEntries] = useState<FeedbackEntry[]>(() =>
    createInitialFeedbackEntries()
  );

  // Supervisor Push Notifications
  const [alerts, setAlerts] = useState<SupervisorAlert[]>(() => createInitialSupervisorAlerts());
  const [activeToastAlert, setActiveToastAlert] = useState<SupervisorAlert | null>(null);
  const [templateCursor, setTemplateCursor] = useState<number>(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.lang = currentLang.code;
  }, [currentLang]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const applyLiveCoordinates = useCallback((lat: number, lng: number, accuracy: number | null) => {
    if (demoOverrideRef.current !== 'none') return;
    const distance = calculateDistanceMeters(lat, lng, LPU_MAIN_GATE.lat, LPU_MAIN_GATE.lng);
    setGpsState({
      lat,
      lng,
      distanceMeters: distance,
      accuracyMeters: accuracy ? Math.round(accuracy) : null,
      source: 'live-gps',
      permissionStatus: 'granted',
      verified: distance <= LPU_CAMPUS_RADIUS_METERS,
      lastCheckedIST: formatFullISTStamp(),
    });
  }, []);

  const applyFallbackCoordinates = useCallback((permissionStatus: 'denied' | 'unavailable') => {
    if (demoOverrideRef.current !== 'none') return;
    setGpsState({
      lat: LPU_MAIN_GATE.lat,
      lng: LPU_MAIN_GATE.lng,
      distanceMeters: 0,
      accuracyMeters: null,
      source: 'campus-fallback',
      permissionStatus,
      verified: true,
      lastCheckedIST: formatFullISTStamp(),
    });
  }, []);

  const refreshLiveGps = useCallback(() => {
    setDemoOverrideMode('none');
    demoOverrideRef.current = 'none';

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      applyFallbackCoordinates('unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyLiveCoordinates(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      (err) => {
        applyFallbackCoordinates(err.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  }, [applyFallbackCoordinates, applyLiveCoordinates]);

  // Watch live GPS coordinates on mount
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      applyFallbackCoordinates('unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyLiveCoordinates(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      (err) => {
        applyFallbackCoordinates(err.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        applyLiveCoordinates(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      () => {
        // Keep current fallback or previous coords silently
      },
      { enableHighAccuracy: true, maximumAge: 15000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [applyFallbackCoordinates, applyLiveCoordinates]);

  const speak = useCallback(
    (nativeText: string, englishText?: string, bcp47Override?: string) => {
      const bcp47 = bcp47Override || currentLang.bcp47;
      setSubtitle({
        nativeText,
        englishText: englishText || nativeText,
        langBcp47: bcp47,
        isSpeaking: true,
      });
      speakWithWebSpeech({
        nativeText,
        englishText,
        bcp47,
        rate: speechSpeed,
        onStart: () => setSubtitle((prev) => ({ ...prev, isSpeaking: true })),
        onEnd: () => setSubtitle((prev) => ({ ...prev, isSpeaking: false })),
      });
    },
    [currentLang.bcp47, speechSpeed]
  );

  const setBottomTab = useCallback((tab: BottomTab) => {
    setLastBottomTab(tab);
    setActiveView(tab);
    setIsMenuDrawerOpen(false);
  }, []);

  const openDrawerRoute = useCallback((route: DrawerRoute) => {
    setActiveView(route);
    setIsMenuDrawerOpen(false);
  }, []);

  const goBackFromDrawerRoute = useCallback(() => {
    setActiveView(lastBottomTab);
  }, [lastBottomTab]);

  const toggleInsideCampus = useCallback(() => {
    if (insideCampus) {
      const outsideDist = calculateDistanceMeters(
        LPU_OUTSIDE_DEMO_COORDS.lat,
        LPU_OUTSIDE_DEMO_COORDS.lng,
        LPU_MAIN_GATE.lat,
        LPU_MAIN_GATE.lng
      );
      setDemoOverrideMode('outside');
      demoOverrideRef.current = 'outside';
      setGpsState((prev) => ({
        ...prev,
        lat: LPU_OUTSIDE_DEMO_COORDS.lat,
        lng: LPU_OUTSIDE_DEMO_COORDS.lng,
        distanceMeters: outsideDist,
        source: 'demo-override',
        verified: false,
        lastCheckedIST: formatFullISTStamp(),
      }));
      speak(
        'GPS सत्यापित नहीं है। स्कैनिंग लॉक कर दी गई है।',
        'GPS not verified. Face scanning is locked.',
        currentLang.bcp47
      );
    } else {
      setDemoOverrideMode('inside');
      demoOverrideRef.current = 'inside';
      setGpsState((prev) => ({
        ...prev,
        lat: LPU_MAIN_GATE.lat,
        lng: LPU_MAIN_GATE.lng,
        distanceMeters: 0,
        source: 'demo-override',
        verified: true,
        lastCheckedIST: formatFullISTStamp(),
      }));
      speak(
        'GPS सत्यापित हो गया। अब आप चेहरा स्कैन कर सकते हैं।',
        'GPS verified inside LPU campus. Face scanning is unlocked.',
        currentLang.bcp47
      );
    }
  }, [currentLang.bcp47, insideCampus, speak]);

  const matchWorkerByGender = useCallback((gender: WorkerGender): StaffWorkerRecord => {
    let selected: StaffWorkerRecord;
    if (gender === 'male') {
      const idx = maleCursorRef.current % MALE_WORKERS_POOL.length;
      selected = MALE_WORKERS_POOL[idx];
      const next = (idx + 1) % MALE_WORKERS_POOL.length;
      maleCursorRef.current = next;
      writeSessionValue(SESSION_MALE_CURSOR_KEY, String(next));
    } else {
      const idx = femaleCursorRef.current % FEMALE_WORKERS_POOL.length;
      selected = FEMALE_WORKERS_POOL[idx];
      const next = (idx + 1) % FEMALE_WORKERS_POOL.length;
      femaleCursorRef.current = next;
      writeSessionValue(SESSION_FEMALE_CURSOR_KEY, String(next));
    }

    setWorker(selected);
    setTasks(selected.tasks);
    setPaidLeaveBalance(selected.leavesLeft.paid);
    setSickLeaveBalance(selected.leavesLeft.sick);
    setReliefRequested(false);
    setReliefHandoverConfirmed(false);
    setReliefEtaText(`${selected.buddyName} · ${selected.buddyDistance}`);
    writeSessionValue(SESSION_WORKER_KEY, selected.uid);

    return selected;
  }, []);

  const completeBiometricLogin = useCallback(
    (matchedWorker?: StaffWorkerRecord) => {
      if (!insideCampus) return;
      const activeWorker = matchedWorker || worker;
      const timeIST = formatFullISTStamp();

      setWorker(activeWorker);
      setTasks(activeWorker.tasks);
      setPaidLeaveBalance(activeWorker.leavesLeft.paid);
      setSickLeaveBalance(activeWorker.leavesLeft.sick);
      setReliefRequested(false);
      setReliefHandoverConfirmed(false);
      setReliefEtaText(`${activeWorker.buddyName} · ${activeWorker.buddyDistance}`);

      setAttendanceTimeIST(timeIST);
      writeSessionValue(SESSION_WORKER_KEY, activeWorker.uid);
      writeSessionValue(SESSION_ATTENDANCE_TIME_KEY, timeIST);

      setAlerts((prev) => [
        {
          id: `checkin-${Date.now()}`,
          title: `Biometric Check-In · ${activeWorker.uid}`,
          englishText: `${activeWorker.name} (${activeWorker.role}) marked present at ${activeWorker.assignedZone} (${gpsState.distanceMeters}m from LPU Main Gate).`,
          translations: {
            hi: `${activeWorker.name} जी (${activeWorker.uid}) की उपस्थिति ${activeWorker.assignedZone} पर दर्ज हुई।`,
            pa: `${activeWorker.name} ਜੀ (${activeWorker.uid}) ਦੀ ਹਾਜ਼ਰੀ ${activeWorker.assignedZone} ਵਿੱਚ ਦਰਜ ਹੋਈ।`,
          },
          timestampIST: timeIST,
          read: true,
        },
        ...prev,
      ]);

      setIsLoggedIn(true);
      setActiveView('duty');
      setLastBottomTab('duty');

      const greeting = buildPersonalizedWorkerGreeting(activeWorker, currentLang.code, timeIST);
      speak(greeting.nativeText, greeting.englishText, currentLang.bcp47);
    },
    [currentLang.bcp47, currentLang.code, gpsState.distanceMeters, insideCampus, speak, worker]
  );

  const logout = useCallback(() => {
    setIsMenuDrawerOpen(false);
    setIsNotifDrawerOpen(false);
    setActiveToastAlert(null);
    setIsLoggedIn(false);
    setActiveView('duty');
    setLastBottomTab('duty');
  }, []);

  const selectLanguage = useCallback(
    (code: string) => {
      const found = INDIAN_LANGUAGES.find((l) => l.code === code) || INDIAN_LANGUAGES[0];
      setCurrentLang(found);
      speak(found.greeting, found.engGreeting, found.bcp47);
    },
    [speak]
  );

  const toggleOfflineMode = useCallback(() => {
    setManualOffline((prev) => {
      const next = !prev;
      if (!next && offlineQueueCount > 0 && browserOnline) {
        const synced = offlineQueueCount;
        setOfflineQueueCount(0);
        speak(
          `${synced} ऑफलाइन अपडेट सिंक हो गए।`,
          `${synced} offline duty updates synced.`,
          currentLang.bcp47
        );
      }
      return next;
    });
  }, [browserOnline, currentLang.bcp47, offlineQueueCount, speak]);

  const verifyTaskProof = useCallback(
    (
      taskIdx: number,
      mode: 'tag' | 'photo',
      payload?: { imageUrl?: string; capturedAtIST?: string; completeDuty?: boolean }
    ) => {
      const target = tasks[taskIdx];
      if (!target) return;

      const markDone = mode === 'photo' && Boolean(payload?.completeDuty);

      setTasks((prev) =>
        prev.map((t, i) => {
          if (i !== taskIdx) return t;
          return {
            ...t,
            tagScanned: mode === 'tag' || markDone ? true : t.tagScanned,
            photoProof: mode === 'photo' ? true : t.photoProof,
            proofImageUrl: payload?.imageUrl || t.proofImageUrl,
            proofCapturedAtIST: payload?.capturedAtIST || t.proofCapturedAtIST,
            done: markDone ? true : t.done,
          };
        })
      );

      if (markDone && isOffline) {
        setOfflineQueueCount((c) => c + 1);
      }

      if (mode === 'photo' && markDone) {
        const msg = buildProofCompletedSpeech(target.code, currentLang.code);
        speak(msg.nativeText, msg.englishText, currentLang.bcp47);
      } else {
        speak(
          `${target.code} सत्यापित हो गया।`,
          `${target.code} proof verified. Checkpoint unlocked.`,
          currentLang.bcp47
        );
      }
    },
    [currentLang.bcp47, currentLang.code, isOffline, speak, tasks]
  );

  const toggleTaskDone = useCallback(
    (taskIdx: number) => {
      const target = tasks[taskIdx];
      if (!target || (target.needsTag && !target.tagScanned)) return;

      const nextDone = !target.done;
      setTasks((prev) => prev.map((t, i) => (i === taskIdx ? { ...t, done: nextDone } : t)));
      if (isOffline) {
        setOfflineQueueCount((c) => c + 1);
      }
      if (nextDone) {
        speak(
          `${target.code} पूरा हो गया।`,
          `${target.code} ${isOffline ? 'saved offline.' : 'completed.'}`,
          currentLang.bcp47
        );
      }
    },
    [currentLang.bcp47, isOffline, speak, tasks]
  );

  const submitBolkeSikayat = useCallback(
    ({
      nativeText,
      englishText,
      languageName,
      languageCode,
    }: {
      nativeText: string;
      englishText: string;
      languageName: string;
      languageCode: string;
    }): VoiceTicket => {
      const id = nextTicketId;
      setNextTicketId((n) => n + 1);
      const ticket: VoiceTicket = {
        id,
        languageName,
        languageCode,
        nativeText,
        englishText,
        createdAtIST: formatISTTime(),
      };
      speak(
        `टिकट #${id} दर्ज हो गया। सुपरवाइजर को भेज दिया गया है।`,
        `Ticket #${id} logged & sent to Supervisor.`,
        languageCode
      );
      return ticket;
    },
    [nextTicketId, speak]
  );

  const requestVoiceLeave = useCallback(
    (type: 'Paid Leave' | 'Sick Leave', reason: string) => {
      const newReq: LeaveRequestItem = {
        id: `lv-${Date.now()}`,
        type,
        dateLabel: `Tomorrow · ${reason}`,
        reason: `Submitted via Voice (${formatFullISTStamp()})`,
        status: 'Requested',
      };
      setLeaveRequests((prev) => [newReq, ...prev]);
      if (type === 'Paid Leave') {
        setPaidLeaveBalance((b) => Math.max(0, b - 1));
      } else {
        setSickLeaveBalance((b) => Math.max(0, b - 1));
      }
      speak(
        `आपकी ${type === 'Paid Leave' ? 'पेड लीव' : 'सिक लीव'} का अनुरोध दर्ज हो गया है।`,
        `${type} request submitted to ${worker.supervisor}.`,
        currentLang.bcp47
      );
    },
    [currentLang.bcp47, speak, worker.supervisor]
  );

  const toggleHappeningAck = useCallback((id: string) => {
    setHappenings((prev) =>
      prev.map((h) => (h.id === id ? { ...h, acknowledged: !h.acknowledged } : h))
    );
  }, []);

  const requestRelief = useCallback(() => {
    setReliefRequested(true);
    setReliefEtaText(`${worker.buddyName} Dispatched · Arriving in 3 mins`);
    speak(
      `रिलीफ अनुरोध भेज दिया गया है। ${worker.buddyName} 3 मिनट में आ रहे हैं।`,
      `Relief requested. ${worker.buddyName} is on the way (ETA 3 mins).`,
      currentLang.bcp47
    );
  }, [currentLang.bcp47, speak, worker.buddyName]);

  const confirmHandover = useCallback(() => {
    setReliefHandoverConfirmed(true);
    setReliefEtaText(`Handover Completed with ${worker.buddyName} · ${formatISTTime()}`);
    speak(
      'शिफ्ट हैंडओवर सफलतापूर्वक पूरा हो गया।',
      `Shift handover confirmed with ${worker.buddyName}.`,
      currentLang.bcp47
    );
  }, [currentLang.bcp47, speak, worker.buddyName]);

  const submitWorkerFeedback = useCallback(
    (rating: number, comment: string) => {
      const entry: FeedbackEntry = {
        id: `fb-${Date.now()}`,
        from: worker.name,
        role: `${worker.id} · ${worker.roleLabel}`,
        rating,
        comment,
        timestampIST: formatFullISTStamp(),
        isWorkerSubmitted: true,
      };
      setFeedbackEntries((prev) => [entry, ...prev]);
      speak(
        'आपका फीडबैक दर्ज कर लिया गया है। धन्यवाद!',
        'Your feedback has been recorded. Thank you!',
        currentLang.bcp47
      );
    },
    [currentLang.bcp47, speak, worker.id, worker.name, worker.roleLabel]
  );

  const replayAlertVoice = useCallback(
    (alert: SupervisorAlert) => {
      const nativeText =
        alert.translations[currentLang.code] || alert.translations.hi || alert.englishText;
      speak(nativeText, alert.englishText, currentLang.bcp47);
      setAlerts((prev) => prev.map((a) => (a.id === alert.id ? { ...a, read: true } : a)));
    },
    [currentLang.bcp47, currentLang.code, speak]
  );

  const dismissToastAlert = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setActiveToastAlert(null);
  }, []);

  const triggerPushAlert = useCallback(() => {
    const template =
      SUPERVISOR_ALERT_TEMPLATES[templateCursor % SUPERVISOR_ALERT_TEMPLATES.length];
    setTemplateCursor((c) => c + 1);

    const newAlert: SupervisorAlert = {
      id: `alert-${Date.now()}`,
      title: template.title,
      englishText: template.englishText,
      translations: template.translations,
      timestampIST: formatFullISTStamp(),
      read: false,
    };

    setAlerts((prev) => [newAlert, ...prev]);
    setActiveToastAlert(newAlert);
    setIsNotifDrawerOpen(false);

    if (soundEnabled) {
      playNotificationChime();
    }

    const nativeText =
      template.translations[currentLang.code] || template.translations.hi || template.englishText;
    window.setTimeout(() => {
      speak(nativeText, template.englishText, currentLang.bcp47);
    }, 220);

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToastAlert(null);
      toastTimerRef.current = null;
    }, 6000);
  }, [currentLang.bcp47, currentLang.code, soundEnabled, speak, templateCursor]);

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const unreadAlertCount = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);

  const value = useMemo<CampusContextValue>(
    () => ({
      isLoggedIn,
      activeView,
      lastBottomTab,
      setBottomTab,
      openDrawerRoute,
      goBackFromDrawerRoute,
      isMenuDrawerOpen,
      setIsMenuDrawerOpen,
      isNotifDrawerOpen,
      setIsNotifDrawerOpen,
      worker,
      gpsState,
      insideCampus,
      toggleInsideCampus,
      refreshLiveGps,
      attendanceTimeIST,
      matchWorkerByGender,
      completeBiometricLogin,
      logout,
      currentLang,
      selectLanguage,
      speechSpeed,
      setSpeechSpeed,
      soundEnabled,
      setSoundEnabled,
      isOffline,
      browserOnline,
      offlineQueueCount,
      toggleOfflineMode,
      subtitle,
      speak,
      tasks,
      verifyTaskProof,
      toggleTaskDone,
      submitBolkeSikayat,
      attendanceDays,
      paidLeaveBalance,
      sickLeaveBalance,
      leaveRequests,
      requestVoiceLeave,
      happenings,
      toggleHappeningAck,
      reliefRequested,
      reliefHandoverConfirmed,
      reliefEtaText,
      requestRelief,
      confirmHandover,
      feedbackEntries,
      submitWorkerFeedback,
      alerts,
      unreadAlertCount,
      activeToastAlert,
      triggerPushAlert,
      dismissToastAlert,
      replayAlertVoice,
      markAllAlertsRead,
    }),
    [
      activeToastAlert,
      activeView,
      alerts,
      attendanceDays,
      attendanceTimeIST,
      browserOnline,
      completeBiometricLogin,
      confirmHandover,
      currentLang,
      dismissToastAlert,
      feedbackEntries,
      goBackFromDrawerRoute,
      gpsState,
      happenings,
      insideCampus,
      isLoggedIn,
      isMenuDrawerOpen,
      isNotifDrawerOpen,
      isOffline,
      lastBottomTab,
      leaveRequests,
      logout,
      markAllAlertsRead,
      matchWorkerByGender,
      offlineQueueCount,
      openDrawerRoute,
      paidLeaveBalance,
      refreshLiveGps,
      reliefEtaText,
      reliefHandoverConfirmed,
      reliefRequested,
      replayAlertVoice,
      requestRelief,
      requestVoiceLeave,
      selectLanguage,
      setBottomTab,
      sickLeaveBalance,
      soundEnabled,
      speak,
      speechSpeed,
      submitBolkeSikayat,
      submitWorkerFeedback,
      subtitle,
      tasks,
      toggleHappeningAck,
      toggleInsideCampus,
      toggleOfflineMode,
      toggleTaskDone,
      triggerPushAlert,
      unreadAlertCount,
      verifyTaskProof,
      worker,
    ]
  );

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
};

export function useCampus(): CampusContextValue {
  const ctx = useContext(CampusContext);
  if (!ctx) {
    throw new Error('useCampus must be used within CampusProvider');
  }
  return ctx;
}
