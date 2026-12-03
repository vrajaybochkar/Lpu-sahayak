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

export interface TaskItem {
  id: string;
  code: string;
  title: string;
  desc: string;
  tagScanned: boolean;
  photoProof: boolean;
  needsTag: boolean;
  needsPhoto: boolean;
  done: boolean;
  btn: string;
  proofImageUrl?: string;
  proofCapturedAtIST?: string;
}

export type WorkerGender = 'male' | 'female';

export type StaffRole =
  | 'Security Guard'
  | 'Housekeeping'
  | 'Mess Chef'
  | 'Mess Helper'
  | 'Maintenance';

export interface WorkerIdentity {
  id: string;
  uid: string;
  name: string;
  gender: WorkerGender;
  role: StaffRole;
  roleLabel: string;
  assignedZone: string;
  area: string;
  shiftTime: string;
  supervisor: string;
  buddyName: string;
  buddyDistance: string;
  attendancePercent: number;
  leavesLeft: {
    paid: number;
    sick: number;
  };
  baseSalary: number;
  overtimePay: number;
  festivalBonus: number;
}

export interface StaffWorkerRecord extends WorkerIdentity {
  tasks: TaskItem[];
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

export type AttendanceDayStatus = 'present' | 'absent' | 'leave' | 'off';

export interface AttendanceDay {
  day: number;
  status: AttendanceDayStatus;
  note?: string;
}

export interface LeaveRequestItem {
  id: string;
  type: 'Paid Leave' | 'Sick Leave';
  dateLabel: string;
  reason: string;
  status: 'Approved' | 'Requested';
}

export interface CampusHappening {
  id: string;
  category: 'VIP Visit' | 'Convocation' | 'Campus Fest' | 'Staff Welfare';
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
  isWorkerSubmitted?: boolean;
}

export interface VoiceTicket {
  id: number;
  languageName: string;
  languageCode: string;
  nativeText: string;
  englishText: string;
  createdAtIST: string;
}
