import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INDIAN_LANGUAGES,
  LPU_CAMPUS_RADIUS_METERS,
  LPU_MAIN_GATE,
  LPU_OUTSIDE_DEMO_COORDS,
  STAFF_ROLES,
  SUPERVISOR_ALERT_TEMPLATES,
  assignRandomDutyForRole,
  buildGpsVerificationSpeech,
  buildPersonalizedWorkerGreeting,
  buildProofCompletedSpeech,
  calculateDistanceMeters,
  formatFullISTStamp,
  formatISTDateLabel,
  formatISTTime,
  generateWorkerEmployeeId,
  getHostelCode4,
  getISTDateKey,
  normalizeHostelName,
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
  StaffRole,
  StudentComplaint,
  SubmittedTaskApprovalItem,
  SubmittedWorkProof,
  SubtitleState,
  SupervisorAlert,
  TaskApprovalStatus,
  TaskItem,
  VoiceIssueStatus,
  VoiceTicket,
  WorkerGender,
  WorkerProfile,
} from '../types/sahayak';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { playNotificationChime, speakWithWebSpeech } from '../utils/speech';

const LS_WORKER_PROFILE = 'lpu_worker_profile';
const LS_LEGACY_WORKER_PROFILE = 'sahayak_worker_profile';
const LS_ACTIVE_DUTY = 'sahayak_active_duty';
const LS_ATTENDANCE_LOGS = 'sahayak_attendance_logs';
const LS_SUBMITTED_PROOFS = 'sahayak_submitted_proofs';
const LS_TASK_STATES = 'sahayak_task_states';
const LS_TASK_APPROVALS = 'sahayak_task_approvals';
const LS_VOICE_TICKETS = 'sahayak_voice_tickets';
const LS_STUDENT_COMPLAINTS = 'sahayak_student_complaints';
const LS_LEAVE_REQUESTS = 'sahayak_leave_requests';
const LS_FEEDBACK_ENTRIES = 'sahayak_feedback_entries';
const LS_HAPPENINGS = 'sahayak_happenings';
const LS_RELIEF_LOGS = 'sahayak_relief_logs';
const LS_ALERTS = 'sahayak_supervisor_alerts';
const SS_IS_SESSION_ACTIVE = 'isSessionActive';
const SS_ACTIVE_VIEW = 'lpu_active_view';
const SS_LAST_BOTTOM_TAB = 'lpu_last_bottom_tab';
const SESSION_IDLE_TIMEOUT_MS = 245 * 1000; // 245 seconds (~240-250s)

interface PersistedTaskState {
  tagScanned: boolean;
  nfcVerifiedAtIST?: string;
  beforePhotoProof: boolean;
  beforeProofImageUrl?: string;
  beforeProofCapturedAtIST?: string;
  afterPhotoProof: boolean;
  afterProofImageUrl?: string;
  afterProofCapturedAtIST?: string;
  approvalStatus: TaskApprovalStatus;
  wardenReviewNote?: string;
  done: boolean;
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

function readStoredWorkerProfile(): WorkerProfile | null {
  const current = readJsonFromStorage<WorkerProfile | null>(LS_WORKER_PROFILE, null);
  if (current) return current;
  const legacy = readJsonFromStorage<WorkerProfile | null>(LS_LEGACY_WORKER_PROFILE, null);
  if (legacy) {
    writeJsonToStorage(LS_WORKER_PROFILE, legacy);
    try {
      localStorage.removeItem(LS_LEGACY_WORKER_PROFILE);
    } catch {
      // ignore
    }
    return legacy;
  }
  return null;
}

export interface RegisterWorkerInput {
  name: string;
  hostel: string;
  gender: WorkerGender;
  role: StaffRole;
  preferredLangCode: string;
  referenceFaceUrl: string;
  eyeSnapshotUrl?: string;
  faceDescriptor: number[];
  eyeGeometry?: number[];
}

interface CampusContextValue {
  // Onboarding & Worker Profile
  workerProfile: WorkerProfile | null;
  showOnboardingSuccessId: boolean;
  registerWorkerProfile: (input: RegisterWorkerInput) => WorkerProfile;
  completeOnboardingToDuty: () => void;
  logoutToRegistration: () => void;

  // Navigation State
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

  // Live GPS & Daily Biometric Check-In
  gpsState: GpsLocationState;
  gpsChecking: boolean;
  insideCampus: boolean;
  toggleInsideCampus: () => void;
  refreshLiveGps: () => void;
  runAutoGpsCheck: (force?: boolean) => void;
  attendanceLogs: AttendanceCheckInLog[];
  todayCheckIn: AttendanceCheckInLog | null;
  completeBiometricLogin: (liveSnapshotUrl?: string) => void;
  completeDailyCheckOut: () => void;
  lockToDailyCheckIn: (notice?: string) => void;
  sessionLockNotice: string | null;
  clearSessionLockNotice: () => void;

  // Auto-Resolved Schedule Scoped to Hostel & Role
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
  setLiveSubtitle: (hindiText: string, englishText: string, isSpeaking?: boolean) => void;
  speak: (nativeText: string, englishText?: string, bcp47Override?: string) => void;

  // Duty Checkpoints (NFC + Before Work + After Work + Warden Approval)
  tasks: TaskItem[];
  submittedTaskApprovals: SubmittedTaskApprovalItem[];
  verifyTaskProof: (
    taskIdx: number,
    mode: 'tag' | 'before_photo' | 'after_photo',
    payload?: { imageUrl?: string; capturedAtIST?: string }
  ) => void;
  submitTaskForWardenApproval: (taskIdx: number) => void;
  approveSubmittedTask: (taskId: string, note?: string) => void;
  rejectSubmittedTask: (taskId: string, note?: string) => void;

  // Voice Issue Tickets (Worker -> Warden with Dual Hindi + English + Progress Notifications)
  voiceTickets: VoiceTicket[];
  submitBolkeSikayat: (params: {
    nativeText: string;
    hindiText: string;
    englishText: string;
    languageName: string;
    languageCode: string;
    audioUrl?: string;
  }) => VoiceTicket;
  updateVoiceTicketStatus: (ticketId: number, status: VoiceIssueStatus) => void;

  // Student Complaints (Student -> Warden -> Worker)
  studentComplaints: StudentComplaint[];
  submitStudentComplaint: (params: {
    studentName: string;
    studentRegNo: string;
    hostel: string;
    roomOrArea: string;
    category: StaffRole;
    description: string;
  }) => StudentComplaint;
  assignStudentComplaintToWorker: (
    complaintId: string,
    assignedRole: StaffRole,
    assignedHostel: string,
    wardenNote?: string
  ) => void;
  resolveStudentComplaint: (complaintId: string) => void;

  // Attendance & Leaves
  paidLeaveBalance: number;
  sickLeaveBalance: number;
  leaveRequests: LeaveRequestItem[];
  requestVoiceLeave: (type: 'Paid Leave' | 'Sick Leave', reason: string) => void;

  // Happenings
  happenings: CampusHappening[];
  toggleHappeningAck: (id: string) => void;

  // Shift Handover & Relief (Worker Handover + Warden Approval)
  reliefLogs: ReliefRequestLog[];
  activeRelief: ReliefRequestLog | null;
  requestRelief: () => void;
  confirmHandover: (buddyName?: string) => void;
  approveReliefRequest: (id: string) => void;
  rejectReliefRequest: (id: string) => void;

  // Feedback & Ratings
  feedbackEntries: FeedbackEntry[];
  submitWorkerFeedback: (rating: number, comment: string) => void;

  // Push & Bell Notifications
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

  const [showOnboardingSuccessId, setShowOnboardingSuccessId] = useState<boolean>(false);

  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(() => {
    const stored = readStoredWorkerProfile();
    if (!stored) return null;
    if (!STAFF_ROLES.includes(stored.role)) return null;

    const cleanHostel = normalizeHostelName(stored.hostel || 'BH-5');
    const expectedPrefix = getHostelCode4(cleanHostel);
    const fixedStaffId =
      stored.staffId && stored.staffId.length === 9 && (stored.hostel !== cleanHostel || stored.staffId.startsWith('BH16') || stored.staffId.startsWith('GH11'))
        ? `${expectedPrefix}${stored.staffId.slice(4)}`
        : stored.staffId;

    const normalized: WorkerProfile = {
      ...stored,
      hostel: cleanHostel,
      staffId: fixedStaffId,
      faceDescriptor: stored.faceDescriptor || [],
    };
    if (normalized.hostel !== stored.hostel || normalized.staffId !== stored.staffId) {
      writeJsonToStorage(LS_WORKER_PROFILE, normalized);
    }
    return normalized;
  });

  const [workerSchedule, setWorkerSchedule] = useState<ResolvedWorkerSchedule | null>(() => {
    const storedProfile = readStoredWorkerProfile();
    if (!storedProfile || !STAFF_ROLES.includes(storedProfile.role)) return null;
    const cleanHostel = normalizeHostelName(storedProfile.hostel || 'BH-5');
    const expectedStaffId =
      storedProfile.staffId && storedProfile.staffId.length === 9 && (storedProfile.hostel !== cleanHostel || storedProfile.staffId.startsWith('BH16') || storedProfile.staffId.startsWith('GH11'))
        ? `${getHostelCode4(cleanHostel)}${storedProfile.staffId.slice(4)}`
        : storedProfile.staffId;

    const storedDuty = readJsonFromStorage<ResolvedWorkerSchedule | null>(LS_ACTIVE_DUTY, null);
    if (storedDuty && storedDuty.role === storedProfile.role) {
      const sanitizedZone = storedDuty.assignedZone
        .replace(/BH-15\+/gi, 'BH-15')
        .replace(/GH-10\+/gi, 'GH-10');
      const sanitizedCheckpoints = storedDuty.checkpoints.map((cp) =>
        cp.replace(/BH-15\+/gi, 'BH-15').replace(/GH-10\+/gi, 'GH-10')
      );
      const sanitizedDuty: ResolvedWorkerSchedule = {
        ...storedDuty,
        wardenCode: expectedStaffId,
        assignedZone: sanitizedZone,
        checkpoints: sanitizedCheckpoints,
      };
      if (
        sanitizedDuty.assignedZone !== storedDuty.assignedZone ||
        sanitizedDuty.wardenCode !== storedDuty.wardenCode
      ) {
        writeJsonToStorage(LS_ACTIVE_DUTY, sanitizedDuty);
      }
      return sanitizedDuty;
    }
    return assignRandomDutyForRole(expectedStaffId, storedProfile.role, cleanHostel);
  });

  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceCheckInLog[]>(() =>
    readJsonFromStorage<AttendanceCheckInLog[]>(LS_ATTENDANCE_LOGS, []).map((log) => ({
      ...log,
      staffId: log.staffId.startsWith('BH16')
        ? `BH15${log.staffId.slice(4)}`
        : log.staffId.startsWith('GH11')
        ? `GH10${log.staffId.slice(4)}`
        : log.staffId,
      assignedZone: log.assignedZone
        .replace(/BH-15\+/gi, 'BH-15')
        .replace(/GH-10\+/gi, 'GH-10'),
    }))
  );
  const [submittedProofs, setSubmittedProofs] = useState<SubmittedWorkProof[]>(() =>
    readJsonFromStorage<SubmittedWorkProof[]>(LS_SUBMITTED_PROOFS, [])
  );
  const [taskStates, setTaskStates] = useState<Record<string, PersistedTaskState>>(() =>
    readJsonFromStorage<Record<string, PersistedTaskState>>(LS_TASK_STATES, {})
  );
  const [submittedTaskApprovals, setSubmittedTaskApprovals] = useState<SubmittedTaskApprovalItem[]>(
    () => readJsonFromStorage<SubmittedTaskApprovalItem[]>(LS_TASK_APPROVALS, [])
  );
  const [voiceTickets, setVoiceTickets] = useState<VoiceTicket[]>(() =>
    readJsonFromStorage<VoiceTicket[]>(LS_VOICE_TICKETS, []).map((t) => ({
      ...t,
      status:
        (t.status as string) === 'Submitted' ? ('Sent to Warden' as VoiceIssueStatus) : t.status,
    }))
  );
  const [studentComplaints, setStudentComplaints] = useState<StudentComplaint[]>(() =>
    readJsonFromStorage<StudentComplaint[]>(LS_STUDENT_COMPLAINTS, [])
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
    readJsonFromStorage<SupervisorAlert[]>(LS_ALERTS, []).filter(
      (a) => !a.id.startsWith('checkin-') && !a.id.startsWith('checkout-')
    )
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

  // Session is active ONLY if enrolled profile exists in localStorage AND isSessionActive === "true" in sessionStorage
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      const hasProfile = Boolean(localStorage.getItem(LS_WORKER_PROFILE));
      const sessionActive = sessionStorage.getItem(SS_IS_SESSION_ACTIVE) === 'true';
      return hasProfile && sessionActive;
    } catch {
      return false;
    }
  });
  const [sessionLockNotice, setSessionLockNotice] = useState<string | null>(null);
  const clearSessionLockNotice = useCallback(() => setSessionLockNotice(null), []);
  const lastActiveMsRef = useRef<number>(Date.now());

  const [activeView, setActiveView] = useState<AppView>(() => {
    try {
      const saved = sessionStorage.getItem(SS_ACTIVE_VIEW) as AppView | null;
      if (
        saved === 'duty' ||
        saved === 'attendance' ||
        saved === 'happenings' ||
        saved === 'relief' ||
        saved === 'feedback' ||
        saved === 'settings'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'duty';
  });
  const [lastBottomTab, setLastBottomTab] = useState<BottomTab>(() => {
    try {
      const saved = sessionStorage.getItem(SS_LAST_BOTTOM_TAB) as BottomTab | null;
      if (saved === 'duty' || saved === 'attendance' || saved === 'happenings') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'duty';
  });
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState<boolean>(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState<boolean>(false);

  // Live GPS + Geofence Verification
  const [demoOverrideMode, setDemoOverrideMode] = useState<'none' | 'inside' | 'outside'>('none');
  const demoOverrideRef = useRef<'none' | 'inside' | 'outside'>('none');
  useEffect(() => {
    demoOverrideRef.current = demoOverrideMode;
  }, [demoOverrideMode]);

  const [gpsChecking, setGpsChecking] = useState<boolean>(false);
  const lastAutoGpsRef = useRef<number>(0);
  const [gpsState, setGpsState] = useState<GpsLocationState>(() => ({
    lat: LPU_MAIN_GATE.lat,
    lng: LPU_MAIN_GATE.lng,
    distanceMeters: 0,
    accuracyMeters: null,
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
    hindiText: workerProfile
      ? `नमस्ते ${workerProfile.name} जी! अपनी समस्या बोलकर बताएं।`
      : 'LPU Sahayak में आपका स्वागत है।',
    englishText: workerProfile
      ? `Namaste ${workerProfile.name}! Welcome to LPU Sahayak.`
      : 'Welcome to LPU Sahayak. Please complete one-time worker registration.',
    langBcp47: initialLang.bcp47,
    isSpeaking: false,
  }));

  const [activeToastAlert, setActiveToastAlert] = useState<SupervisorAlert | null>(null);
  const [templateCursor, setTemplateCursor] = useState<number>(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.lang = currentLang.code;
  }, [currentLang]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SS_ACTIVE_VIEW, activeView);
    } catch {
      // ignore
    }
  }, [activeView]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SS_LAST_BOTTOM_TAB, lastBottomTab);
    } catch {
      // ignore
    }
  }, [lastBottomTab]);

  // 245-second inactivity / background lock relying strictly on native sessionStorage persistence (never localStorage)
  useEffect(() => {
    if (!isLoggedIn) return;

    const markActiveNow = () => {
      lastActiveMsRef.current = Date.now();
      try {
        sessionStorage.setItem(SS_IS_SESSION_ACTIVE, 'true');
      } catch {
        // ignore storage errors
      }
    };

    markActiveNow();
    let lastWrite = Date.now();
    const onUserActivity = () => {
      const now = Date.now();
      if (now - lastWrite >= 2000) {
        lastWrite = now;
        markActiveNow();
      }
    };

    const checkSessionExpired = () => {
      try {
        const sessionActive = sessionStorage.getItem(SS_IS_SESSION_ACTIVE) === 'true';
        const elapsed = Date.now() - lastActiveMsRef.current;
        if (!sessionActive || elapsed >= SESSION_IDLE_TIMEOUT_MS) {
          sessionStorage.removeItem(SS_IS_SESSION_ACTIVE);
          setIsMenuDrawerOpen(false);
          setIsNotifDrawerOpen(false);
          setActiveToastAlert(null);
          setSessionLockNotice(
            !sessionActive
              ? 'Session ended. Please verify GPS & Face Login.'
              : 'Session closed after inactivity. Please verify GPS & Eye/Face to log in.'
          );
          setIsLoggedIn(false);
        }
      } catch {
        // ignore
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkSessionExpired();
      }
    };

    window.addEventListener('pointerdown', onUserActivity, { passive: true });
    window.addEventListener('keydown', onUserActivity, { passive: true });
    window.addEventListener('touchstart', onUserActivity, { passive: true });
    window.addEventListener('scroll', onUserActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    const intervalId = window.setInterval(checkSessionExpired, 5000);

    return () => {
      window.removeEventListener('pointerdown', onUserActivity);
      window.removeEventListener('keydown', onUserActivity);
      window.removeEventListener('touchstart', onUserActivity);
      window.removeEventListener('scroll', onUserActivity);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [isLoggedIn]);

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
    writeJsonToStorage(LS_TASK_APPROVALS, submittedTaskApprovals);
  }, [submittedTaskApprovals]);

  useEffect(() => {
    writeJsonToStorage(LS_VOICE_TICKETS, voiceTickets);
  }, [voiceTickets]);

  useEffect(() => {
    writeJsonToStorage(LS_STUDENT_COMPLAINTS, studentComplaints);
  }, [studentComplaints]);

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

  useEffect(() => {
    if (workerSchedule) {
      writeJsonToStorage(LS_ACTIVE_DUTY, workerSchedule);
    }
  }, [workerSchedule]);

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

  const probeBrowserGps = useCallback(
    (maximumAge: number): Promise<
      | { ok: true; lat: number; lng: number; accuracy: number | null }
      | { ok: false; permissionStatus: 'denied' | 'unavailable' }
    > => {
      return new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          resolve({ ok: false, permissionStatus: 'unavailable' });
          return;
        }

        let settled = false;
        const done = (
          res:
            | { ok: true; lat: number; lng: number; accuracy: number | null }
            | { ok: false; permissionStatus: 'denied' | 'unavailable' }
        ) => {
          if (settled) return;
          settled = true;
          resolve(res);
        };

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            done({
              ok: true,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy ?? null,
            });
          },
          (err) => {
            if (err.code === 2 || err.code === 3) {
              // Retry once with coarse/network location before falling back
              navigator.geolocation.getCurrentPosition(
                (pos2) => {
                  done({
                    ok: true,
                    lat: pos2.coords.latitude,
                    lng: pos2.coords.longitude,
                    accuracy: pos2.coords.accuracy ?? null,
                  });
                },
                (err2) => {
                  done({
                    ok: false,
                    permissionStatus: err2.code === 1 ? 'denied' : 'unavailable',
                  });
                },
                { enableHighAccuracy: false, timeout: 4000, maximumAge: 30000 }
              );
              return;
            }
            done({
              ok: false,
              permissionStatus: err.code === 1 ? 'denied' : 'unavailable',
            });
          },
          { enableHighAccuracy: true, timeout: 4500, maximumAge }
        );
      });
    },
    []
  );

  const refreshLiveGps = useCallback(() => {
    setDemoOverrideMode('none');
    demoOverrideRef.current = 'none';
    setGpsChecking(true);

    probeBrowserGps(10000).then((res) => {
      if (res.ok) {
        applyLiveCoordinates(res.lat, res.lng, res.accuracy);
      } else {
        applyFallbackCoordinates(res.permissionStatus);
      }
      setGpsChecking(false);
    });
  }, [applyFallbackCoordinates, applyLiveCoordinates, probeBrowserGps]);

  useEffect(() => {
    probeBrowserGps(15000).then((res) => {
      if (res.ok) {
        applyLiveCoordinates(res.lat, res.lng, res.accuracy);
      } else {
        applyFallbackCoordinates(res.permissionStatus);
      }
    });

    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        applyLiveCoordinates(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      () => {},
      { enableHighAccuracy: false, maximumAge: 20000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [applyFallbackCoordinates, applyLiveCoordinates, probeBrowserGps]);

  const speak = useCallback(
    (nativeText: string, englishText?: string, bcp47Override?: string) => {
      const bcp47 = bcp47Override || currentLang.bcp47;
      setSubtitle({
        nativeText,
        hindiText: nativeText,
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

  const setLiveSubtitle = useCallback(
    (hindiText: string, englishText: string, isSpeaking: boolean = false) => {
      setSubtitle({
        nativeText: hindiText,
        hindiText,
        englishText,
        langBcp47: currentLang.bcp47,
        isSpeaking,
      });
    },
    [currentLang.bcp47]
  );

  const runAutoGpsCheck = useCallback(
    (force: boolean = false) => {
      const now = Date.now();
      if (!force && now - lastAutoGpsRef.current < 1500) {
        return;
      }
      lastAutoGpsRef.current = now;

      setDemoOverrideMode('none');
      demoOverrideRef.current = 'none';
      setGpsChecking(true);

      probeBrowserGps(10000).then((res) => {
        if (res.ok) {
          const distance = calculateDistanceMeters(
            res.lat,
            res.lng,
            LPU_MAIN_GATE.lat,
            LPU_MAIN_GATE.lng
          );
          const isInside = distance <= LPU_CAMPUS_RADIUS_METERS;
          applyLiveCoordinates(res.lat, res.lng, res.accuracy);
          setGpsChecking(false);
          const voice = buildGpsVerificationSpeech(isInside, currentLang.code, distance);
          speak(voice.nativeText, voice.englishText, currentLang.bcp47);
        } else {
          // Preview iframe / desktop browser fallback verifies campus gate automatically
          applyFallbackCoordinates(res.permissionStatus);
          setGpsChecking(false);
          const voice = buildGpsVerificationSpeech(true, currentLang.code, 0);
          speak(voice.nativeText, voice.englishText, currentLang.bcp47);
        }
      });
    },
    [
      applyFallbackCoordinates,
      applyLiveCoordinates,
      currentLang.bcp47,
      currentLang.code,
      probeBrowserGps,
      speak,
    ]
  );

  const pushWorkerNotification = useCallback(
    (params: {
      title: string;
      englishText: string;
      hindiText: string;
      showToast?: boolean;
    }) => {
      const alertItem: SupervisorAlert = {
        id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: params.title,
        englishText: params.englishText,
        translations: {
          hi: params.hindiText,
          en: params.englishText,
        },
        timestampIST: formatFullISTStamp(),
        read: false,
      };
      setAlerts((prev) => [alertItem, ...prev]);

      if (params.showToast) {
        setActiveToastAlert(alertItem);
        if (soundEnabled) playNotificationChime();
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setActiveToastAlert(null);
          toastTimerRef.current = null;
        }, 6000);
      }
    },
    [soundEnabled]
  );

  const activeAssignedZone = workerSchedule?.assignedZone || null;

  const tasks = useMemo<TaskItem[]>(() => {
    if (!workerSchedule) return [];
    return workerSchedule.checkpoints.map((cp, cpIdx) => {
      const id = `${workerSchedule.id}-cp-${cpIdx}`;
      const persisted = taskStates[id];
      const approvalStatus: TaskApprovalStatus = persisted?.approvalStatus || 'pending';
      return {
        id,
        scheduleId: workerSchedule.id,
        code: `${workerSchedule.assignedZone.toUpperCase()} · #${cpIdx + 1}`,
        title: cp,
        desc: `Shift: ${workerSchedule.shiftTime} · ID: ${workerSchedule.wardenCode}`,
        shiftTime: workerSchedule.shiftTime,
        zone: workerSchedule.assignedZone,
        tagScanned: persisted?.tagScanned ?? false,
        nfcVerifiedAtIST: persisted?.nfcVerifiedAtIST,
        beforePhotoProof: persisted?.beforePhotoProof ?? false,
        beforeProofImageUrl: persisted?.beforeProofImageUrl,
        beforeProofCapturedAtIST: persisted?.beforeProofCapturedAtIST,
        afterPhotoProof: persisted?.afterPhotoProof ?? false,
        afterProofImageUrl: persisted?.afterProofImageUrl,
        afterProofCapturedAtIST: persisted?.afterProofCapturedAtIST,
        done: persisted?.done ?? approvalStatus === 'approved',
        approvalStatus,
        wardenReviewNote: persisted?.wardenReviewNote,
        btn: 'Submit for Warden Approval',
      };
    });
  }, [taskStates, workerSchedule]);

  const registerWorkerProfile = useCallback(
    (input: RegisterWorkerInput): WorkerProfile => {
      const nowIST = formatFullISTStamp();
      const { employeeId, sequenceNumber } = generateWorkerEmployeeId(
        input.hostel,
        input.name,
        input.gender
      );

      const profile: WorkerProfile = {
        staffId: employeeId,
        sequenceNumber,
        name: input.name.trim(),
        hostel: input.hostel.trim(),
        gender: input.gender,
        role: input.role,
        preferredLangCode: input.preferredLangCode,
        referenceFaceUrl: input.referenceFaceUrl,
        eyeSnapshotUrl: input.eyeSnapshotUrl,
        faceDescriptor: input.faceDescriptor,
        eyeGeometry: input.eyeGeometry,
        registeredAtIST: nowIST,
      };

      setWorkerProfile(profile);
      writeJsonToStorage(LS_WORKER_PROFILE, profile);

      const chosenLang =
        INDIAN_LANGUAGES.find((l) => l.code === profile.preferredLangCode) || INDIAN_LANGUAGES[0];
      setCurrentLang(chosenLang);

      const assignedDuty = assignRandomDutyForRole(
        profile.staffId,
        profile.role,
        profile.hostel
      );
      setWorkerSchedule(assignedDuty);
      writeJsonToStorage(LS_ACTIVE_DUTY, assignedDuty);

      // Show generated 9-char Employee ID card, then require automatic GPS verification + Face/Eye Login
      setShowOnboardingSuccessId(true);
      setIsLoggedIn(false);
      setActiveView('duty');
      setLastBottomTab('duty');

      const greeting = buildPersonalizedWorkerGreeting(
        { ...profile, assignedZone: assignedDuty.assignedZone },
        chosenLang.code,
        nowIST
      );
      speak(greeting.nativeText, greeting.englishText, chosenLang.bcp47);

      return profile;
    },
    [speak]
  );

  const completeOnboardingToDuty = useCallback(() => {
    setShowOnboardingSuccessId(false);
    setIsLoggedIn(false);
    setActiveView('duty');
    setLastBottomTab('duty');
    runAutoGpsCheck(true);
  }, [runAutoGpsCheck]);

  const logoutToRegistration = useCallback(() => {
    try {
      localStorage.removeItem(LS_WORKER_PROFILE);
      localStorage.removeItem(LS_LEGACY_WORKER_PROFILE);
      localStorage.removeItem(LS_ACTIVE_DUTY);
      sessionStorage.removeItem(SS_IS_SESSION_ACTIVE);
    } catch {
      // ignore
    }
    setWorkerProfile(null);
    setWorkerSchedule(null);
    setShowOnboardingSuccessId(false);
    setIsLoggedIn(false);
    setIsMenuDrawerOpen(false);
    setIsNotifDrawerOpen(false);
    setActiveToastAlert(null);
    setActiveView('duty');
    setLastBottomTab('duty');
  }, []);

  const lockToDailyCheckIn = useCallback((notice?: string) => {
    try {
      sessionStorage.removeItem(SS_IS_SESSION_ACTIVE);
    } catch {
      // ignore
    }
    setIsMenuDrawerOpen(false);
    setIsNotifDrawerOpen(false);
    setActiveToastAlert(null);
    setSessionLockNotice(typeof notice === 'string' ? notice : null);
    setIsLoggedIn(false);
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
      setGpsChecking(false);
      setGpsState((prev) => ({
        ...prev,
        lat: LPU_OUTSIDE_DEMO_COORDS.lat,
        lng: LPU_OUTSIDE_DEMO_COORDS.lng,
        distanceMeters: outsideDist,
        source: 'demo-override',
        verified: false,
        lastCheckedIST: formatFullISTStamp(),
      }));
      const voice = buildGpsVerificationSpeech(false, currentLang.code, outsideDist);
      speak(voice.nativeText, voice.englishText, currentLang.bcp47);
    } else {
      setDemoOverrideMode('inside');
      demoOverrideRef.current = 'inside';
      setGpsChecking(false);
      setGpsState((prev) => ({
        ...prev,
        lat: LPU_MAIN_GATE.lat,
        lng: LPU_MAIN_GATE.lng,
        distanceMeters: 0,
        source: 'demo-override',
        verified: true,
        lastCheckedIST: formatFullISTStamp(),
      }));
      const voice = buildGpsVerificationSpeech(true, currentLang.code, 0);
      speak(voice.nativeText, voice.englishText, currentLang.bcp47);
    }
  }, [currentLang.bcp47, currentLang.code, insideCampus, speak]);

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

      // Preserve today's existing duty tasks across multiple same-day check-ins/check-outs
      const keepExistingDuty =
        Boolean(existingToday) &&
        Boolean(workerSchedule) &&
        workerSchedule?.wardenCode === workerProfile.staffId;

      const assignedDuty = keepExistingDuty
        ? workerSchedule!
        : assignRandomDutyForRole(
            workerProfile.staffId,
            workerProfile.role,
            workerProfile.hostel
          );

      if (!keepExistingDuty) {
        setWorkerSchedule(assignedDuty);
        writeJsonToStorage(LS_ACTIVE_DUTY, assignedDuty);
      }

      const locationLabel = assignedDuty.assignedZone;

      // Mark attendance strictly ONCE per day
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

      lastActiveMsRef.current = Date.now();
      try {
        sessionStorage.setItem(SS_IS_SESSION_ACTIVE, 'true');
      } catch {
        // ignore
      }

      setSessionLockNotice(null);
      setShowOnboardingSuccessId(false);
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
      workerSchedule,
    ]
  );

  const completeDailyCheckOut = useCallback(() => {
    if (!workerProfile) return;
    const outTimeIST = formatFullISTStamp();
    const dateKey = getISTDateKey();
    const dateLabel = formatISTDateLabel();
    const locationLabel = workerSchedule?.assignedZone || workerProfile.hostel;

    // Update today's single attendance record with latest check-out time (attendance remains 1 entry/day)
    setAttendanceLogs((prev) => {
      const hasToday = prev.some(
        (l) =>
          l.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase() &&
          l.dateKeyIST === dateKey
      );
      if (hasToday) {
        return prev.map((l) =>
          l.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase() &&
          l.dateKeyIST === dateKey
            ? { ...l, checkOutTimeIST: outTimeIST }
            : l
        );
      }
      const newLog: AttendanceCheckInLog = {
        id: `att-${Date.now()}`,
        staffId: workerProfile.staffId,
        workerName: workerProfile.name,
        role: workerProfile.role,
        assignedZone: locationLabel,
        dateKeyIST: dateKey,
        dateLabelIST: dateLabel,
        timeIST: outTimeIST,
        checkOutTimeIST: outTimeIST,
        lat: gpsState.lat,
        lng: gpsState.lng,
        distanceMeters: gpsState.distanceMeters,
        faceSnapshotUrl: workerProfile.referenceFaceUrl,
      };
      return [newLog, ...prev];
    });

    const checkOutNativeMap: Record<string, string> = {
      hi: `${workerProfile.name} जी, आपका चेक-आउट दर्ज हो गया है। धन्यवाद!`,
      pa: `${workerProfile.name} ਜੀ, ਤੁਹਾਡਾ ਚੈੱਕ-ਆਊਟ ਦਰਜ ਹੋ ਗਿਆ ਹੈ। ਧੰਨਵਾਦ!`,
      bn: `${workerProfile.name} জি, আপনার চেক-আউট নথিভুক্ত হয়েছে। ধন্যবাদ!`,
      te: `${workerProfile.name} గారు, మీ చెక్-అవుట్ నమోదైంది. ధన్యవాదాలు!`,
      en: `${workerProfile.name}, checked out at ${outTimeIST}. Session closed.`,
    };
    speak(
      checkOutNativeMap[currentLang.code] || checkOutNativeMap.hi,
      `Checked out at ${outTimeIST}. Duty session closed.`,
      currentLang.bcp47
    );

    try {
      sessionStorage.removeItem(SS_IS_SESSION_ACTIVE);
    } catch {
      // ignore
    }

    setIsMenuDrawerOpen(false);
    setIsNotifDrawerOpen(false);
    setActiveToastAlert(null);
    setSessionLockNotice(`Checked out at ${outTimeIST} · Duty session closed.`);
    setIsLoggedIn(false);
    setActiveView('duty');
    setLastBottomTab('duty');

    try {
      window.close();
    } catch {
      // Browser security ignores window.close() for non-popup tabs; user stays on Login screen
    }
  }, [
    currentLang.bcp47,
    currentLang.code,
    gpsState.distanceMeters,
    gpsState.lat,
    gpsState.lng,
    speak,
    workerProfile,
    workerSchedule?.assignedZone,
  ]);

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

  const upsertTaskApprovalRecord = useCallback(
    (target: TaskItem, nextState: PersistedTaskState) => {
      if (
        !workerProfile ||
        !nextState.tagScanned ||
        !nextState.beforePhotoProof ||
        !nextState.afterPhotoProof ||
        !nextState.beforeProofImageUrl ||
        !nextState.afterProofImageUrl
      ) {
        return;
      }

      const nowIST = formatFullISTStamp();
      const record: SubmittedTaskApprovalItem = {
        id: target.id,
        taskCode: target.code,
        taskTitle: target.title,
        workerId: workerProfile.staffId,
        workerName: workerProfile.name,
        workerRole: workerProfile.role,
        hostel: workerProfile.hostel,
        zone: target.zone || activeAssignedZone || workerProfile.hostel,
        shiftTime: target.shiftTime,
        nfcVerifiedAtIST: nextState.nfcVerifiedAtIST || nowIST,
        beforePhotoUrl: nextState.beforeProofImageUrl,
        beforeCapturedAtIST: nextState.beforeProofCapturedAtIST || nowIST,
        afterPhotoUrl: nextState.afterProofImageUrl,
        afterCapturedAtIST: nextState.afterProofCapturedAtIST || nowIST,
        submittedAtIST: nowIST,
        status: 'Submitted for Warden Approval',
      };

      setSubmittedTaskApprovals((prev) => {
        const withoutExisting = prev.filter((item) => item.id !== target.id);
        return [record, ...withoutExisting];
      });
    },
    [activeAssignedZone, workerProfile]
  );

  const verifyTaskProof = useCallback(
    (
      taskIdx: number,
      mode: 'tag' | 'before_photo' | 'after_photo',
      payload?: { imageUrl?: string; capturedAtIST?: string }
    ) => {
      const target = tasks[taskIdx];
      if (!target) return;

      const stampIST = payload?.capturedAtIST || formatFullISTStamp();
      let updatedSnapshot: PersistedTaskState | null = null;

      setTaskStates((prev) => {
        const existing: PersistedTaskState = prev[target.id] || {
          tagScanned: false,
          beforePhotoProof: false,
          afterPhotoProof: false,
          approvalStatus: 'pending',
          done: false,
        };

        const nextTagScanned = mode === 'tag' ? true : existing.tagScanned;
        const nextBeforePhoto = mode === 'before_photo' ? true : existing.beforePhotoProof;
        const nextAfterPhoto = mode === 'after_photo' ? true : existing.afterPhotoProof;
        const allThreeComplete = nextTagScanned && nextBeforePhoto && nextAfterPhoto;

        const nextState: PersistedTaskState = {
          tagScanned: nextTagScanned,
          nfcVerifiedAtIST:
            mode === 'tag' ? stampIST : existing.nfcVerifiedAtIST || (nextTagScanned ? stampIST : undefined),
          beforePhotoProof: nextBeforePhoto,
          beforeProofImageUrl:
            mode === 'before_photo' ? payload?.imageUrl || existing.beforeProofImageUrl : existing.beforeProofImageUrl,
          beforeProofCapturedAtIST:
            mode === 'before_photo' ? stampIST : existing.beforeProofCapturedAtIST,
          afterPhotoProof: nextAfterPhoto,
          afterProofImageUrl:
            mode === 'after_photo' ? payload?.imageUrl || existing.afterProofImageUrl : existing.afterProofImageUrl,
          afterProofCapturedAtIST:
            mode === 'after_photo' ? stampIST : existing.afterProofCapturedAtIST,
          approvalStatus: allThreeComplete ? 'submitted' : 'pending',
          wardenReviewNote: allThreeComplete ? undefined : existing.wardenReviewNote,
          done: false,
        };

        updatedSnapshot = nextState;
        return {
          ...prev,
          [target.id]: nextState,
        };
      });

      if ((mode === 'before_photo' || mode === 'after_photo') && payload?.imageUrl && workerProfile) {
        const proofRecord: SubmittedWorkProof = {
          id: `proof-${Date.now()}`,
          taskId: target.id,
          checkpointTitle: target.title,
          phase: mode === 'before_photo' ? 'Before Work' : 'After Work',
          staffId: workerProfile.staffId,
          workerName: workerProfile.name,
          role: workerProfile.role,
          assignedZone: target.zone || activeAssignedZone || workerProfile.hostel,
          capturedAtIST: stampIST,
          lat: gpsState.lat,
          lng: gpsState.lng,
          imageUrl: payload.imageUrl,
        };
        setSubmittedProofs((prev) => [proofRecord, ...prev]);
      }

      // Schedule approval queue sync right after state update
      window.setTimeout(() => {
        if (updatedSnapshot) {
          upsertTaskApprovalRecord(target, updatedSnapshot);
        }
      }, 0);

      if (mode === 'tag') {
        speak(
          `${target.code} एनएफसी टैग सत्यापित हो गया। अब पहले और बाद की फोटो अपलोड करें।`,
          `NFC tag verified for ${target.code}. Upload Before-Work and After-Work photos.`,
          currentLang.bcp47
        );
      } else {
        const phase = mode === 'before_photo' ? 'Before Work' : 'After Work';
        const msg = buildProofCompletedSpeech(target.code, currentLang.code, phase);
        speak(msg.nativeText, msg.englishText, currentLang.bcp47);
      }
    },
    [
      activeAssignedZone,
      currentLang.bcp47,
      currentLang.code,
      gpsState.lat,
      gpsState.lng,
      speak,
      tasks,
      upsertTaskApprovalRecord,
      workerProfile,
    ]
  );

  const submitTaskForWardenApproval = useCallback(
    (taskIdx: number) => {
      const target = tasks[taskIdx];
      if (!target || !target.tagScanned || !target.beforePhotoProof || !target.afterPhotoProof) return;

      const persisted: PersistedTaskState = {
        tagScanned: target.tagScanned,
        nfcVerifiedAtIST: target.nfcVerifiedAtIST,
        beforePhotoProof: target.beforePhotoProof,
        beforeProofImageUrl: target.beforeProofImageUrl,
        beforeProofCapturedAtIST: target.beforeProofCapturedAtIST,
        afterPhotoProof: target.afterPhotoProof,
        afterProofImageUrl: target.afterProofImageUrl,
        afterProofCapturedAtIST: target.afterProofCapturedAtIST,
        approvalStatus: 'submitted',
        done: false,
      };

      setTaskStates((prev) => ({
        ...prev,
        [target.id]: persisted,
      }));
      upsertTaskApprovalRecord(target, persisted);

      if (isOffline) setOfflineQueueCount((c) => c + 1);
      speak(
        `${target.title} वार्डन की मंजूरी के लिए भेज दिया गया है।`,
        `${target.title} submitted for Warden approval.`,
        currentLang.bcp47
      );
    },
    [currentLang.bcp47, isOffline, speak, tasks, upsertTaskApprovalRecord]
  );

  const approveSubmittedTask = useCallback(
    (taskId: string, note?: string) => {
      const nowIST = formatFullISTStamp();
      const targetItem = submittedTaskApprovals.find((item) => item.id === taskId);

      setSubmittedTaskApprovals((prev) =>
        prev.map((item) =>
          item.id === taskId
            ? { ...item, status: 'Approved', reviewedAtIST: nowIST, wardenNote: note?.trim() }
            : item
        )
      );

      setTaskStates((prev) => {
        const existing = prev[taskId];
        if (!existing) return prev;
        return {
          ...prev,
          [taskId]: {
            ...existing,
            approvalStatus: 'approved',
            done: true,
            wardenReviewNote: note?.trim(),
          },
        };
      });

      const taskTitle = targetItem?.taskTitle || taskId;
      pushWorkerNotification({
        title: 'Task Approved by Warden',
        englishText: `Your task "${taskTitle}" has been approved by the Warden.`,
        hindiText: `आपका कार्य "${taskTitle}" वार्डन द्वारा स्वीकृत कर दिया गया है।`,
        showToast: true,
      });
    },
    [pushWorkerNotification, submittedTaskApprovals]
  );

  const rejectSubmittedTask = useCallback(
    (taskId: string, note?: string) => {
      const nowIST = formatFullISTStamp();
      const targetItem = submittedTaskApprovals.find((item) => item.id === taskId);
      const reason = note?.trim() || 'Please retake clearer Before/After proof photos.';

      setSubmittedTaskApprovals((prev) =>
        prev.map((item) =>
          item.id === taskId
            ? { ...item, status: 'Rejected', reviewedAtIST: nowIST, wardenNote: reason }
            : item
        )
      );

      setTaskStates((prev) => {
        const existing = prev[taskId];
        if (!existing) return prev;
        return {
          ...prev,
          [taskId]: {
            ...existing,
            approvalStatus: 'rejected',
            done: false,
            wardenReviewNote: reason,
          },
        };
      });

      const taskTitle = targetItem?.taskTitle || taskId;
      pushWorkerNotification({
        title: 'Task Rejected by Warden',
        englishText: `Your task "${taskTitle}" was rejected by the Warden: ${reason}`,
        hindiText: `आपका कार्य "${taskTitle}" वार्डन द्वारा अस्वीकृत किया गया है: ${reason}`,
        showToast: true,
      });
    },
    [pushWorkerNotification, submittedTaskApprovals]
  );

  const submitBolkeSikayat = useCallback(
    ({
      nativeText,
      hindiText,
      englishText,
      languageName,
      languageCode,
      audioUrl,
    }: {
      nativeText: string;
      hindiText: string;
      englishText: string;
      languageName: string;
      languageCode: string;
      audioUrl?: string;
    }): VoiceTicket => {
      const nextId =
        voiceTickets.reduce((max, t) => Math.max(max, t.id), 100) + 1;
      const nowIST = formatFullISTStamp();
      const workerId = workerProfile?.staffId || 'WORKER';
      const hostel = workerProfile?.hostel || activeAssignedZone || 'LPU Campus';

      const ticket: VoiceTicket = {
        id: nextId,
        workerId,
        workerName: workerProfile?.name || 'LPU Staff',
        workerRole: workerProfile?.role || 'Housekeeping Staff',
        hostel,
        languageName,
        languageCode,
        nativeText,
        hindiText,
        englishText,
        audioUrl,
        status: 'Sent to Warden',
        createdAtIST: nowIST,
      };

      setVoiceTickets((prev) => [ticket, ...prev]);

      // Add entry to Supervisor Alerts (unread -> increments Bell badge) so worker tracks live status
      const supervisorIssueAlert: SupervisorAlert = {
        id: `issue-${nextId}`,
        voiceTicketId: nextId,
        voiceIssueStatus: 'Sent to Warden',
        workerId,
        hostel,
        nativeText,
        title: `Issue #${nextId} · ${workerId} · ${hostel}`,
        englishText,
        translations: {
          hi: hindiText,
          en: englishText,
        },
        timestampIST: nowIST,
        read: false,
      };
      setAlerts((prev) => [supervisorIssueAlert, ...prev]);

      // Brief toast confirmation banner: "Issue sent to Warden"
      setActiveToastAlert({
        ...supervisorIssueAlert,
        title: 'Issue sent to Warden',
        englishText: 'Issue sent to Warden',
      });
      if (soundEnabled) playNotificationChime();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToastAlert(null);
        toastTimerRef.current = null;
      }, 4000);

      setSubtitle({
        nativeText: hindiText,
        hindiText,
        englishText,
        langBcp47: languageCode,
        isSpeaking: false,
      });

      return ticket;
    },
    [activeAssignedZone, soundEnabled, voiceTickets, workerProfile]
  );

  const updateVoiceTicketStatus = useCallback(
    (ticketId: number, status: VoiceIssueStatus) => {
      const nowIST = formatFullISTStamp();
      setVoiceTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status, updatedAtIST: nowIST } : t))
      );

      setAlerts((prev) =>
        prev.map((a) =>
          a.voiceTicketId === ticketId
            ? { ...a, voiceIssueStatus: status, timestampIST: nowIST }
            : a
        )
      );

      const statusHindiMap: Record<VoiceIssueStatus, string> = {
        'Sent to Warden': 'वार्डन को भेज दिया गया है',
        'Seen by Warden': 'वार्डन ने देख लिया है',
        'In Progress': 'कार्य प्रगति पर है',
        Resolved: 'समस्या हल हो गई है',
      };

      pushWorkerNotification({
        title: `Issue #${ticketId} · ${status}`,
        englishText: `Warden updated your issue #${ticketId} status to: ${status}.`,
        hindiText: `वार्डन ने आपकी शिकायत #${ticketId} की स्थिति अपडेट की: ${statusHindiMap[status]}।`,
        showToast: true,
      });
    },
    [pushWorkerNotification]
  );

  const submitStudentComplaint = useCallback(
    (params: {
      studentName: string;
      studentRegNo: string;
      hostel: string;
      roomOrArea: string;
      category: StaffRole;
      description: string;
    }): StudentComplaint => {
      const complaint: StudentComplaint = {
        id: `CMP-${Date.now().toString().slice(-5)}`,
        studentName: params.studentName.trim(),
        studentRegNo: params.studentRegNo.trim().toUpperCase(),
        hostel: params.hostel.trim(),
        roomOrArea: params.roomOrArea.trim(),
        category: params.category,
        description: params.description.trim(),
        createdAtIST: formatFullISTStamp(),
        status: 'Pending Warden Review',
      };
      setStudentComplaints((prev) => [complaint, ...prev]);
      return complaint;
    },
    []
  );

  const assignStudentComplaintToWorker = useCallback(
    (
      complaintId: string,
      assignedRole: StaffRole,
      assignedHostel: string,
      wardenNote?: string
    ) => {
      const target = studentComplaints.find((c) => c.id === complaintId);
      setStudentComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: 'Assigned to Worker',
                assignedRole,
                assignedHostel,
                assignedWorkerId:
                  workerProfile &&
                  workerProfile.role === assignedRole &&
                  workerProfile.hostel === assignedHostel
                    ? workerProfile.staffId
                    : undefined,
                wardenNote: wardenNote?.trim(),
              }
            : c
        )
      );

      if (target) {
        pushWorkerNotification({
          title: `Student Task · ${assignedHostel}`,
          englishText: `Warden assigned a student complaint from ${assignedHostel} (${target.roomOrArea}) to ${assignedRole}: ${target.description}`,
          hindiText: `वार्डन ने ${assignedHostel} (${target.roomOrArea}) की छात्र शिकायत ${assignedRole} को सौंपी है: ${target.description}`,
          showToast: true,
        });
      }
    },
    [pushWorkerNotification, studentComplaints, workerProfile]
  );

  const resolveStudentComplaint = useCallback(
    (complaintId: string) => {
      const nowIST = formatFullISTStamp();
      const target = studentComplaints.find((c) => c.id === complaintId);
      setStudentComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? { ...c, status: 'Resolved by Worker', resolvedAtIST: nowIST }
            : c
        )
      );
      if (target) {
        speak(
          `${target.roomOrArea} की छात्र समस्या हल कर दी गई है।`,
          `Student complaint at ${target.hostel} (${target.roomOrArea}) marked resolved.`,
          currentLang.bcp47
        );
      }
    },
    [currentLang.bcp47, speak, studentComplaints]
  );

  // Day-1 clean leave balance derived strictly from submitted leaves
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
    const zoneLabel = activeAssignedZone || workerProfile.hostel;
    const entry: ReliefRequestLog = {
      id: `rel-${Date.now()}`,
      staffId: workerProfile.staffId,
      workerName: workerProfile.name,
      zone: zoneLabel,
      requestedAtIST: formatFullISTStamp(),
      status: 'Requested',
      handoverConfirmed: false,
    };
    setReliefLogs((prev) => [entry, ...prev]);
    speak(
      'शिफ्ट रिलीफ अनुरोध वार्डन को भेज दिया गया है।',
      `Shift relief request logged for ${zoneLabel}.`,
      currentLang.bcp47
    );
  }, [activeAssignedZone, currentLang.bcp47, speak, workerProfile]);

  const confirmHandover = useCallback(
    (buddyName?: string) => {
      const nowIST = formatFullISTStamp();
      const buddy = buddyName?.trim() || 'Incoming Shift Worker';
      setReliefLogs((prev) => {
        if (prev.length === 0) {
          if (!workerProfile) return prev;
          return [
            {
              id: `rel-${Date.now()}`,
              staffId: workerProfile.staffId,
              workerName: workerProfile.name,
              zone: activeAssignedZone || workerProfile.hostel,
              requestedAtIST: nowIST,
              status: 'Requested',
              handoverConfirmed: true,
              handoverBuddyName: buddy,
              confirmedAtIST: nowIST,
            },
          ];
        }
        return prev.map((item, idx) =>
          idx === 0
            ? {
                ...item,
                handoverConfirmed: true,
                handoverBuddyName: buddy,
                confirmedAtIST: nowIST,
              }
            : item
        );
      });
      speak(
        `${buddy} के साथ शिफ्ट हैंडओवर पूरा हो गया।`,
        `Worker-to-worker shift handover confirmed with ${buddy}.`,
        currentLang.bcp47
      );
    },
    [activeAssignedZone, currentLang.bcp47, speak, workerProfile]
  );

  const approveReliefRequest = useCallback(
    (id: string) => {
      const nowIST = formatFullISTStamp();
      const item = reliefLogs.find((r) => r.id === id);
      setReliefLogs((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'Approved', reviewedAtIST: nowIST } : r
        )
      );
      if (item) {
        pushWorkerNotification({
          title: 'Shift Relief Approved',
          englishText: `Warden approved your shift relief request for ${item.zone}.`,
          hindiText: `${item.zone} के लिए आपका शिफ्ट रिलीफ अनुरोध वार्डन द्वारा स्वीकृत हो गया है।`,
          showToast: true,
        });
      }
    },
    [pushWorkerNotification, reliefLogs]
  );

  const rejectReliefRequest = useCallback(
    (id: string) => {
      const nowIST = formatFullISTStamp();
      const item = reliefLogs.find((r) => r.id === id);
      setReliefLogs((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'Rejected', reviewedAtIST: nowIST } : r
        )
      );
      if (item) {
        pushWorkerNotification({
          title: 'Shift Relief Rejected',
          englishText: `Warden rejected your shift relief request for ${item.zone}.`,
          hindiText: `${item.zone} के लिए आपका शिफ्ट रिलीफ अनुरोध वार्डन द्वारा अस्वीकृत किया गया है।`,
          showToast: true,
        });
      }
    },
    [pushWorkerNotification, reliefLogs]
  );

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
      showOnboardingSuccessId,
      registerWorkerProfile,
      completeOnboardingToDuty,
      logoutToRegistration,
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
      gpsChecking,
      insideCampus,
      toggleInsideCampus,
      refreshLiveGps,
      runAutoGpsCheck,
      attendanceLogs,
      todayCheckIn,
      completeBiometricLogin,
      completeDailyCheckOut,
      lockToDailyCheckIn,
      sessionLockNotice,
      clearSessionLockNotice,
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
      setLiveSubtitle,
      speak,
      tasks,
      submittedTaskApprovals,
      verifyTaskProof,
      submitTaskForWardenApproval,
      approveSubmittedTask,
      rejectSubmittedTask,
      voiceTickets,
      submitBolkeSikayat,
      updateVoiceTicketStatus,
      studentComplaints,
      submitStudentComplaint,
      assignStudentComplaintToWorker,
      resolveStudentComplaint,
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
      approveReliefRequest,
      rejectReliefRequest,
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
      approveReliefRequest,
      approveSubmittedTask,
      assignStudentComplaintToWorker,
      attendanceLogs,
      browserOnline,
      clearSessionLockNotice,
      completeBiometricLogin,
      completeDailyCheckOut,
      completeOnboardingToDuty,
      confirmHandover,
      currentLang,
      dismissToastAlert,
      feedbackEntries,
      goBackFromDrawerRoute,
      gpsChecking,
      gpsState,
      happenings,
      insideCampus,
      isLoggedIn,
      isMenuDrawerOpen,
      isNotifDrawerOpen,
      isOffline,
      lastBottomTab,
      leaveRequests,
      lockToDailyCheckIn,
      logoutToRegistration,
      markAllAlertsRead,
      offlineQueueCount,
      openDrawerRoute,
      paidLeaveBalance,
      refreshLiveGps,
      registerWorkerProfile,
      rejectReliefRequest,
      rejectSubmittedTask,
      reliefLogs,
      replayAlertVoice,
      requestRelief,
      requestVoiceLeave,
      resolveStudentComplaint,
      runAutoGpsCheck,
      selectLanguage,
      sessionLockNotice,
      setBottomTab,
      setLiveSubtitle,
      showOnboardingSuccessId,
      sickLeaveBalance,
      soundEnabled,
      speak,
      speechSpeed,
      studentComplaints,
      submitBolkeSikayat,
      submitStudentComplaint,
      submitTaskForWardenApproval,
      submitWorkerFeedback,
      submittedProofs,
      submittedTaskApprovals,
      subtitle,
      tasks,
      todayCheckIn,
      toggleHappeningAck,
      toggleInsideCampus,
      toggleOfflineMode,
      triggerPushAlert,
      unreadAlertCount,
      updateVoiceTicketStatus,
      verifyTaskProof,
      voiceTickets,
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
