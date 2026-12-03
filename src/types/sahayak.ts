export type BottomTab = 'duty' | 'attendance' | 'salary' | 'happenings';
export type DrawerRoute = 'relief' | 'feedback' | 'settings';
export type AppView = BottomTab | DrawerRoute;

export interface IndianLanguage {
  code: string;
  bcp47: string;
  native: string;
  name: string;
  greeting: string;
  engGreeting: string;
}

export type WorkerGender = 'female' | 'male';

export type StaffRole =
  | 'Housekeeping Staff'
  | 'Security Guard'
  | 'Chef / Mess Staff'
  | 'Maintenance / Electrician'
  | 'Gardener / Grounds'
  | 'Other Worker';

export interface WorkerProfile {
  staffId: string;
  name: string;
  gender: WorkerGender;
  role: StaffRole;
  preferredLangCode: string;
  referenceFaceUrl: string;
  registeredAtIST: string;
}

export interface ResolvedWorkerSchedule {
  id: string;
  wardenCode: string;
  role: StaffRole;
  shiftTime: string;
  assignedZone: string;
  checkpoints: string[];
}

export interface TaskItem {
  id: string;
  scheduleId: string;
  code: string;
  title: string;
  desc: string;
  shiftTime: string;
  zone: string;
  tagScanned: boolean;
  photoProof: boolean;
  needsTag: boolean;
  needsPhoto: boolean;
  done: boolean;
  btn: string;
  proofImageUrl?: string;
  proofCapturedAtIST?: string;
}

export interface AttendanceCheckInLog {
  id: string;
  staffId: string;
  workerName: string;
  role: StaffRole;
  assignedZone: string;
  dateKeyIST: string;
  dateLabelIST: string;
  timeIST: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  faceSnapshotUrl?: string;
}

export interface SubmittedWorkProof {
  id: string;
  taskId: string;
  checkpointTitle: string;
  staffId: string;
  workerName: string;
  role: StaffRole;
  assignedZone: string;
  capturedAtIST: string;
  lat: number;
  lng: number;
  imageUrl: string;
}

export interface GpsLocationState {
  lat: number;
  lng: number;
  distanceMeters: number;
  accuracyMeters: number | null;
  source: 'live-gps' | 'campus-fallback' | 'demo-override';
  permissionStatus: 'prompt' | 'granted' | 'denied' | 'unavailable';
  verified: boolean;
  lastCheckedIST: string;
}

export interface SupervisorAlert {
  id: string;
  title: string;
  englishText: string;
  translations: Record<string, string>;
  timestampIST: string;
  read: boolean;
}

export interface SubtitleState {
  nativeText: string;
  englishText: string;
  langBcp47: string;
  isSpeaking: boolean;
}

export interface LeaveRequestItem {
  id: string;
  type: 'Paid Leave' | 'Sick Leave';
  dateLabel: string;
  reason: string;
  status: 'Submitted';
}

export interface CampusHappening {
  id: string;
  category: 'VIP Visit' | 'Convocation' | 'Campus Fest' | 'Staff Welfare' | 'Warden Notice';
  title: string;
  dateTimeIST: string;
  location: string;
  prepNote: string;
  acknowledged: boolean;
}

export interface FeedbackEntry {
  id: string;
  from: string;
  role: string;
  rating: number;
  comment: string;
  timestampIST: string;
}

export interface VoiceTicket {
  id: number;
  languageName: string;
  languageCode: string;
  nativeText: string;
  englishText: string;
  createdAtIST: string;
}

export interface ReliefRequestLog {
  id: string;
  staffId: string;
  workerName: string;
  zone: string;
  requestedAtIST: string;
  confirmedAtIST?: string;
  status: 'Requested' | 'Handover Confirmed';
}
