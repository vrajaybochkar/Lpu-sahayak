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
  assignRandomDutyForRole,
  formatFullISTStamp,
  formatISTDateLabel,
  formatISTTime,
  getISTDateKey,
} from '../data/sahayakData';
import {
  AppView,
  AttendanceCheckInLog,
  BottomTab,
  CampusHappening,
  DrawerRoute,
  FeedbackEntry,
  GpsLocationState,
  IndianLanguage,
  LeaveRequestItem,
  ReliefRequestLog,
  ResolvedWorkerSchedule,
  SubmittedWorkProof,
  SubtitleState,
  SupervisorAlert,
  TaskItem,
  VoiceTicket,
  WorkerProfile,
} from '../types/sahayak';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { playNotificationChime, speakWithWebSpeech } from '../utils/speech';

const LS_WORKER_PROFILE = 'sahayak_worker_profile';
const LS_ACTIVE_DUTY = 'sahayak_active_duty';
const LS_ATTENDANCE_LOGS = 'sahayak_attendance_logs';
const LS_SUBMITTED_PROOFS = 'sahayak_submitted_proofs';
const LS_TASK_STATES = 'sahayak_task_states';
const LS_LEAVE_REQUESTS = 'sahayak_leave_requests';
const LS_FEEDBACK_ENTRIES = 'sahayak_feedback_entries';
const LS_HAPPENINGS = 'sahayak_happenings';
const LS_RELIEF_LOGS = 'sahayak_relief_logs';
const LS_ALERTS = 'sahayak_supervisor_alerts';

interface PersistedTaskState {
  tagScanned: boolean;
  photoProof: boolean;
  done: boolean;
  proofImageUrl?: string;
  proofCapturedAtIST?: string;
}

function readJsonFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

interface CampusContextValue {
  // Onboarding & Worker Profile
  workerProfile: WorkerProfile | null;
  registerWorkerProfile: (profile: Omit<WorkerProfile, 'registeredAtIST'>) => void;
  resetWorkerOnboarding: () => void;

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

  // Live GPS & Daily Check-In
  gpsState: GpsLocationState;
  insideCampus: boolean;
  toggleInsideCampus: () => void;
  refreshLiveGps: () => void;
  attendanceLogs: AttendanceCheckInLog[];
  todayCheckIn: AttendanceCheckInLog | null;
  completeBiometricLogin: (liveSnapshotUrl?: string) => void;
  logout: () => void;

  // Auto-Resolved Schedule Linked to Warden-Issued Code
  workerSchedule: ResolvedWorkerSchedule | null;
  activeAssignedZone: string | null;
  submittedProofs: SubmittedWorkProof[];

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

  // Tab 2: Leaves
  paidLeaveBalance: number;
  sickLeaveBalance: number;
  leaveRequests: LeaveRequestItem[];
  requestVoiceLeave: (type: 'Paid Leave' | 'Sick Leave', reason: string) => void;

  // Tab 4: Happenings
  happenings: CampusHappening[];
  toggleHappeningAck: (id: string) => void;

  // Drawer 1: Shift Handover & Relief
  reliefLogs: ReliefRequestLog[];
  activeRelief: ReliefRequestLog | null;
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

  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(() =>
    readJsonFromStorage<WorkerProfile | null>(LS_WORKER_PROFILE, null)
  );
  const [workerSchedule, setWorkerSchedule] = useState<ResolvedWorkerSchedule | null>(() => {
    const storedProfile = readJsonFromStorage<WorkerProfile | null>(LS_WORKER_PROFILE, null);
    if (!storedProfile) return null;
    const storedDuty = readJsonFromStorage<ResolvedWorkerSchedule | null>(LS_ACTIVE_DUTY, null);
    if (storedDuty && storedDuty.role === storedProfile.role) return storedDuty;
    return assignRandomDutyForRole(storedProfile.staffId, storedProfile.role);
  });
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceCheckInLog[]>(() =>
    readJsonFromStorage<AttendanceCheckInLog[]>(LS_ATTENDANCE_LOGS, [])
  );
  const [submittedProofs, setSubmittedProofs] = useState<SubmittedWorkProof[]>(() =>
    readJsonFromStorage<SubmittedWorkProof[]>(LS_SUBMITTED_PROOFS, [])
  );
  const [taskStates, setTaskStates] = useState<Record<string, PersistedTaskState>>(() =>
    readJsonFromStorage<Record<string, PersistedTaskState>>(LS_TASK_STATES, {})
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestItem[]>(() =>
    readJsonFromStorage<LeaveRequestItem[]>(LS_LEAVE_REQUESTS, [])
  );
  const [feedbackEntries, setFeedbackEntries] = useState<FeedbackEntry[]>(() =>
    readJsonFromStorage<FeedbackEntry[]>(LS_FEEDBACK_ENTRIES, [])
  );
  const [happenings, setHappenings] = useState<CampusHappening[]>(() =>
    readJsonFromStorage<CampusHappening[]>(LS_HAPPENINGS, [])
  );
  const [reliefLogs, setReliefLogs] = useState<ReliefRequestLog[]>(() =>
    readJsonFromStorage<ReliefRequestLog[]>(LS_RELIEF_LOGS, [])
  );
  const [alerts, setAlerts] = useState<SupervisorAlert[]>(() =>
    readJsonFromStorage<SupervisorAlert[]>(LS_ALERTS, [])
  );

  const todayKeyIST = getISTDateKey();
  const todayCheckIn = useMemo(() => {
    if (!workerProfile) return null;
    return (
      attendanceLogs.find(
        (log) =>
          log.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase() &&
          log.dateKeyIST === todayKeyIST
      ) || null
    );
  }, [attendanceLogs, todayKeyIST, workerProfile]);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    if (!workerProfile) return false;
    return Boolean(todayCheckIn);
  });

  const [activeView, setActiveView] = useState<AppView>('duty');
  const [lastBottomTab, setLastBottomTab] = useState<BottomTab>('duty');
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState<boolean>(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState<boolean>(false);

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

  const initialLang = useMemo(() => {
    if (workerProfile) {
      return (
        INDIAN_LANGUAGES.find((l) => l.code === workerProfile.preferredLangCode) ||
        INDIAN_LANGUAGES[0]
      );
    }
    return INDIAN_LANGUAGES[0];
  }, [workerProfile]);

  const [currentLang, setCurrentLang] = useState<IndianLanguage>(initialLang);
  const [speechSpeed, setSpeechSpeed] = useState<number>(0.96);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [manualOffline, setManualOffline] = useState<boolean>(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const isOffline = manualOffline || !browserOnline;

  const [subtitle, setSubtitle] = useState<SubtitleState>(() => ({
    nativeText: workerProfile
      ? `नमस्ते ${workerProfile.name} जी! LPU Sahayak में आपका स्वागत है।`
      : 'LPU Sahayak में आपका स्वागत है। कृपया अपना पंजीकरण पूरा करें।',
    englishText: workerProfile
      ? `Namaste ${workerProfile.name}! Welcome to LPU Sahayak.`
      : 'Welcome to LPU Sahayak. Please complete one-time worker registration.',
    langBcp47: initialLang.bcp47,
    isSpeaking: false,
  }));

  const [nextTicketId, setNextTicketId] = useState<number>(101);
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

  // Persist collections to localStorage
  useEffect(() => {
    writeJsonToStorage(LS_ATTENDANCE_LOGS, attendanceLogs);
  }, [attendanceLogs]);

  useEffect(() => {
    writeJsonToStorage(LS_SUBMITTED_PROOFS, submittedProofs);
  }, [submittedProofs]);

  useEffect(() => {
    writeJsonToStorage(LS_TASK_STATES, taskStates);
  }, [taskStates]);

  useEffect(() => {
    writeJsonToStorage(LS_LEAVE_REQUESTS, leaveRequests);
  }, [leaveRequests]);

  useEffect(() => {
    writeJsonToStorage(LS_FEEDBACK_ENTRIES, feedbackEntries);
  }, [feedbackEntries]);

  useEffect(() => {
    writeJsonToStorage(LS_HAPPENINGS, happenings);
  }, [happenings]);

  useEffect(() => {
    writeJsonToStorage(LS_RELIEF_LOGS, reliefLogs);
  }, [reliefLogs]);

  useEffect(() => {
    writeJsonToStorage(LS_ALERTS, alerts);
  }, [alerts]);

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
      () => {},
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

  // Automatically resolve the worker's assigned shift, hostel/mess zone, and checkpoints from their Warden-Issued Code + Role
  useEffect(() => {
    if (workerSchedule) {
      writeJsonToStorage(LS_ACTIVE_DUTY, workerSchedule);
    }
  }, [workerSchedule]);

  const activeAssignedZone = workerSchedule?.assignedZone || null;

  // Derive live duty checkpoints from the worker's resolved schedule
  const tasks = useMemo<TaskItem[]>(() => {
    if (!workerSchedule) return [];
    return workerSchedule.checkpoints.map((cp, cpIdx) => {
      const id = `${workerSchedule.id}-cp-${cpIdx}`;
      const persisted = taskStates[id];
      return {
        id,
        scheduleId: workerSchedule.id,
        code: `${workerSchedule.assignedZone.toUpperCase()} · #${cpIdx + 1}`,
        title: cp,
        desc: `Shift: ${workerSchedule.shiftTime} · Code: ${workerSchedule.wardenCode}`,
        shiftTime: workerSchedule.shiftTime,
        zone: workerSchedule.assignedZone,
        tagScanned: persisted?.tagScanned ?? false,
        photoProof: persisted?.photoProof ?? false,
        needsTag: true,
        needsPhoto: true,
        done: persisted?.done ?? false,
        btn: 'Mark Checkpoint Done',
        proofImageUrl: persisted?.proofImageUrl,
        proofCapturedAtIST: persisted?.proofCapturedAtIST,
      };
    });
  }, [taskStates, workerSchedule]);

  const registerWorkerProfile = useCallback(
    (input: Omit<WorkerProfile, 'registeredAtIST'>) => {
      const nowIST = formatFullISTStamp();
      const profile: WorkerProfile = {
        ...input,
        staffId: input.staffId.trim().toUpperCase(),
        name: input.name.trim(),
        registeredAtIST: nowIST,
      };
      setWorkerProfile(profile);
      writeJsonToStorage(LS_WORKER_PROFILE, profile);

      const chosenLang =
        INDIAN_LANGUAGES.find((l) => l.code === profile.preferredLangCode) || INDIAN_LANGUAGES[0];
      setCurrentLang(chosenLang);

      const assignedDuty = assignRandomDutyForRole(profile.staffId, profile.role);
      setWorkerSchedule(assignedDuty);
      writeJsonToStorage(LS_ACTIVE_DUTY, assignedDuty);

      // Record Day-1 enrollment check-in when inside campus GPS
      if (gpsState.verified) {
        const logEntry: AttendanceCheckInLog = {
          id: `att-${Date.now()}`,
          staffId: profile.staffId,
          workerName: profile.name,
          role: profile.role,
          assignedZone: assignedDuty.assignedZone,
          dateKeyIST: getISTDateKey(),
          dateLabelIST: formatISTDateLabel(),
          timeIST: nowIST,
          lat: gpsState.lat,
          lng: gpsState.lng,
          distanceMeters: gpsState.distanceMeters,
          faceSnapshotUrl: profile.referenceFaceUrl,
        };
        setAttendanceLogs((prev) => [logEntry, ...prev]);
      }

      // Immediately open Today's Duty dashboard with their random role-matched duty ready
      setIsLoggedIn(true);
      setActiveView('duty');
      setLastBottomTab('duty');

      const greeting = buildPersonalizedWorkerGreeting(
        { ...profile, assignedZone: assignedDuty.assignedZone },
        chosenLang.code,
        nowIST
      );
      speak(greeting.nativeText, greeting.englishText, chosenLang.bcp47);
    },
    [gpsState.distanceMeters, gpsState.lat, gpsState.lng, gpsState.verified, speak]
  );

  const resetWorkerOnboarding = useCallback(() => {
    try {
      localStorage.removeItem(LS_WORKER_PROFILE);
      localStorage.removeItem(LS_ACTIVE_DUTY);
    } catch {
      // ignore
    }
    setWorkerProfile(null);
    setWorkerSchedule(null);
    setIsLoggedIn(false);
    setIsMenuDrawerOpen(false);
    setIsNotifDrawerOpen(false);
    setActiveView('duty');
    setLastBottomTab('duty');
  }, []);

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

  const completeBiometricLogin = useCallback(
    (liveSnapshotUrl?: string) => {
      if (!insideCampus || !workerProfile) return;
      const timeIST = formatFullISTStamp();
      const dateKey = getISTDateKey();
      const dateLabel = formatISTDateLabel();

      const existingToday = attendanceLogs.find(
        (l) =>
          l.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase() &&
          l.dateKeyIST === dateKey
      );

      // Assign a fresh random duty as per the worker's role upon every login
      const assignedDuty = assignRandomDutyForRole(workerProfile.staffId, workerProfile.role);
      setWorkerSchedule(assignedDuty);
      writeJsonToStorage(LS_ACTIVE_DUTY, assignedDuty);

      const locationLabel = assignedDuty.assignedZone;

      if (!existingToday) {
        const newLog: AttendanceCheckInLog = {
          id: `att-${Date.now()}`,
          staffId: workerProfile.staffId,
          workerName: workerProfile.name,
          role: workerProfile.role,
          assignedZone: locationLabel,
          dateKeyIST: dateKey,
          dateLabelIST: dateLabel,
          timeIST,
          lat: gpsState.lat,
          lng: gpsState.lng,
          distanceMeters: gpsState.distanceMeters,
          faceSnapshotUrl: liveSnapshotUrl || workerProfile.referenceFaceUrl,
        };
        setAttendanceLogs((prev) => [newLog, ...prev]);
      }

      setAlerts((prev) => [
        {
          id: `checkin-${Date.now()}`,
          title: `Daily Check-In · ${workerProfile.staffId}`,
          englishText: `${workerProfile.name} (${workerProfile.role}) checked in for duty at ${locationLabel} (${gpsState.distanceMeters}m from Main Gate).`,
          translations: {
            hi: `${workerProfile.name} जी (${workerProfile.staffId}) की दैनिक उपस्थिति दर्ज हो गई है। आज का कार्य क्षेत्र ${locationLabel} है।`,
            pa: `${workerProfile.name} ਜੀ (${workerProfile.staffId}) ਦੀ ਹਾਜ਼ਰੀ ਦਰਜ ਹੋ ਗਈ ਹੈ। ਅੱਜ ਦੀ ਡਿਊਟੀ ${locationLabel} ਵਿੱਚ ਹੈ।`,
          },
          timestampIST: timeIST,
          read: true,
        },
        ...prev,
      ]);

      setIsLoggedIn(true);
      setActiveView('duty');
      setLastBottomTab('duty');

      const greeting = buildPersonalizedWorkerGreeting(
        { ...workerProfile, assignedZone: locationLabel },
        currentLang.code,
        timeIST
      );
      speak(greeting.nativeText, greeting.englishText, currentLang.bcp47);
    },
    [
      attendanceLogs,
      currentLang.bcp47,
      currentLang.code,
      gpsState.distanceMeters,
      gpsState.lat,
      gpsState.lng,
      insideCampus,
      speak,
      workerProfile,
    ]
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
      if (workerProfile) {
        const updated = { ...workerProfile, preferredLangCode: found.code };
        setWorkerProfile(updated);
        writeJsonToStorage(LS_WORKER_PROFILE, updated);
      }
      speak(found.greeting, found.engGreeting, found.bcp47);
    },
    [speak, workerProfile]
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

      setTaskStates((prev) => {
        const existing = prev[target.id] || {
          tagScanned: false,
          photoProof: false,
          done: false,
        };
        return {
          ...prev,
          [target.id]: {
            tagScanned: mode === 'tag' || markDone ? true : existing.tagScanned,
            photoProof: mode === 'photo' ? true : existing.photoProof,
            done: markDone ? true : existing.done,
            proofImageUrl: payload?.imageUrl || existing.proofImageUrl,
            proofCapturedAtIST: payload?.capturedAtIST || existing.proofCapturedAtIST,
          },
        };
      });

      if (mode === 'photo' && payload?.imageUrl && workerProfile) {
        const proofRecord: SubmittedWorkProof = {
          id: `proof-${Date.now()}`,
          taskId: target.id,
          checkpointTitle: target.title,
          staffId: workerProfile.staffId,
          workerName: workerProfile.name,
          role: workerProfile.role,
          assignedZone: target.zone || activeAssignedZone || 'LPU Campus',
          capturedAtIST: payload.capturedAtIST || formatFullISTStamp(),
          lat: gpsState.lat,
          lng: gpsState.lng,
          imageUrl: payload.imageUrl,
        };
        setSubmittedProofs((prev) => [proofRecord, ...prev]);
      }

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
    [
      activeAssignedZone,
      currentLang.bcp47,
      currentLang.code,
      gpsState.lat,
      gpsState.lng,
      isOffline,
      speak,
      tasks,
      workerProfile,
    ]
  );

  const toggleTaskDone = useCallback(
    (taskIdx: number) => {
      const target = tasks[taskIdx];
      if (!target || (target.needsTag && !target.tagScanned)) return;

      const nextDone = !target.done;
      setTaskStates((prev) => {
        const existing = prev[target.id] || {
          tagScanned: target.tagScanned,
          photoProof: target.photoProof,
          done: target.done,
        };
        return {
          ...prev,
          [target.id]: {
            ...existing,
            done: nextDone,
          },
        };
      });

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
        `Ticket #${id} logged for supervisor review.`,
        languageCode
      );
      return ticket;
    },
    [nextTicketId, speak]
  );

  // Day-1 clean leave balance derived strictly from real submitted leaves
  const paidUsed = leaveRequests.filter((l) => l.type === 'Paid Leave').length;
  const sickUsed = leaveRequests.filter((l) => l.type === 'Sick Leave').length;
  const paidLeaveBalance = Math.max(0, 12 - paidUsed);
  const sickLeaveBalance = Math.max(0, 6 - sickUsed);

  const requestVoiceLeave = useCallback(
    (type: 'Paid Leave' | 'Sick Leave', reason: string) => {
      const newReq: LeaveRequestItem = {
        id: `lv-${Date.now()}`,
        type,
        dateLabel: `Requested · ${formatISTDateLabel()}`,
        reason: `${reason} (${formatFullISTStamp()})`,
        status: 'Submitted',
      };
      setLeaveRequests((prev) => [newReq, ...prev]);
      speak(
        `आपकी ${type === 'Paid Leave' ? 'पेड लीव' : 'सिक लीव'} का अनुरोध दर्ज हो गया है।`,
        `${type} request submitted.`,
        currentLang.bcp47
      );
    },
    [currentLang.bcp47, speak]
  );

  const toggleHappeningAck = useCallback((id: string) => {
    setHappenings((prev) =>
      prev.map((h) => (h.id === id ? { ...h, acknowledged: !h.acknowledged } : h))
    );
  }, []);

  const activeRelief = reliefLogs[0] || null;

  const requestRelief = useCallback(() => {
    if (!workerProfile) return;
    const zoneLabel = activeAssignedZone || 'LPU Campus';
    const entry: ReliefRequestLog = {
      id: `rel-${Date.now()}`,
      staffId: workerProfile.staffId,
      workerName: workerProfile.name,
      zone: zoneLabel,
      requestedAtIST: formatFullISTStamp(),
      status: 'Requested',
    };
    setReliefLogs((prev) => [entry, ...prev]);
    speak(
      'शिफ्ट रिलीफ अनुरोध दर्ज हो गया है।',
      `Shift relief request logged for ${zoneLabel}.`,
      currentLang.bcp47
    );
  }, [activeAssignedZone, currentLang.bcp47, speak, workerProfile]);

  const confirmHandover = useCallback(() => {
    const nowIST = formatFullISTStamp();
    setReliefLogs((prev) =>
      prev.map((item, idx) =>
        idx === 0 ? { ...item, status: 'Handover Confirmed', confirmedAtIST: nowIST } : item
      )
    );
    speak(
      'शिफ्ट हैंडओवर सफलतापूर्वक पूरा हो गया।',
      'Shift handover confirmed.',
      currentLang.bcp47
    );
  }, [currentLang.bcp47, speak]);

  const submitWorkerFeedback = useCallback(
    (rating: number, comment: string) => {
      if (!workerProfile) return;
      const entry: FeedbackEntry = {
        id: `fb-${Date.now()}`,
        from: workerProfile.name,
        role: `${workerProfile.staffId} · ${workerProfile.role}`,
        rating,
        comment,
        timestampIST: formatFullISTStamp(),
      };
      setFeedbackEntries((prev) => [entry, ...prev]);
      speak(
        'आपका फीडबैक दर्ज कर लिया गया है। धन्यवाद!',
        'Your feedback has been recorded. Thank you!',
        currentLang.bcp47
      );
    },
    [currentLang.bcp47, speak, workerProfile]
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

    if (soundEnabled) playNotificationChime();
    const nativeText =
      template.translations[currentLang.code] || template.translations.hi || template.englishText;
    window.setTimeout(() => {
      speak(nativeText, template.englishText, currentLang.bcp47);
    }, 220);

    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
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
      workerProfile,
      registerWorkerProfile,
      resetWorkerOnboarding,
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
      gpsState,
      insideCampus,
      toggleInsideCampus,
      refreshLiveGps,
      attendanceLogs,
      todayCheckIn,
      completeBiometricLogin,
      logout,
      workerSchedule,
      activeAssignedZone,
      submittedProofs,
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
      paidLeaveBalance,
      sickLeaveBalance,
      leaveRequests,
      requestVoiceLeave,
      happenings,
      toggleHappeningAck,
      reliefLogs,
      activeRelief,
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
      activeAssignedZone,
      activeRelief,
      activeToastAlert,
      activeView,
      alerts,
      attendanceLogs,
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
      offlineQueueCount,
      openDrawerRoute,
      paidLeaveBalance,
      refreshLiveGps,
      registerWorkerProfile,
      reliefLogs,
      replayAlertVoice,
      requestRelief,
      requestVoiceLeave,
      resetWorkerOnboarding,
      selectLanguage,
      setBottomTab,
      sickLeaveBalance,
      soundEnabled,
      speak,
      speechSpeed,
      submitBolkeSikayat,
      submitWorkerFeedback,
      submittedProofs,
      subtitle,
      tasks,
      todayCheckIn,
      toggleHappeningAck,
      toggleInsideCampus,
      toggleOfflineMode,
      toggleTaskDone,
      triggerPushAlert,
      unreadAlertCount,
      verifyTaskProof,
      workerProfile,
      workerSchedule,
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
