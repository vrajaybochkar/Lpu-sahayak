export type BottomTab = 'duty' | 'attendance' | 'happenings';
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

// Fixed, locked LPU operational role set
export type StaffRole =
  | 'Housekeeping Staff'
  | 'Chef'
  | 'Mess Staff'
  | 'Security Guard'
  | 'Maintenance'
  | 'Gardener / Grounds'
  | 'Other Worker';

export interface WorkerProfile {
  staffId: string; // Strict 9-char alphanumeric: ^[A-Z0-9]{9}$ e.g. BH01MBV01
  name: string;
  hostel: string;
  gender: WorkerGender;
  role: StaffRole;
  preferredLangCode: string;
  referenceFaceUrl: string;
  eyeSnapshotUrl?: string;
  faceDescriptor: number[]; // 128-float @vladmandic/face-api descriptor
  eyeGeometry?: number[]; // Normalized eye landmark ratios + EAR
  sequenceNumber: string; // 2-digit sequence preserved on hostel transfer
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

export type TaskApprovalStatus = 'pending' | 'submitted' | 'approved' | 'rejected';

export interface TaskItem {
  id: string;
  scheduleId: string;
  code: string;
  title: string;
  desc: string;
  shiftTime: string;
  zone: string;
  tagScanned: boolean;
  nfcVerifiedAtIST?: string;
  beforePhotoProof: boolean;
  beforeProofImageUrl?: string;
  beforeProofCapturedAtIST?: string;
  afterPhotoProof: boolean;
  afterProofImageUrl?: string;
  afterProofCapturedAtIST?: string;
  done: boolean;
  approvalStatus: TaskApprovalStatus;
  wardenReviewNote?: string;
  btn: string;
}

export interface SubmittedTaskApprovalItem {
  id: string;
  taskCode: string;
  taskTitle: string;
  workerId: string;
  workerName: string;
  workerRole: StaffRole;
  hostel: string;
  zone: string;
  shiftTime: string;
  nfcVerifiedAtIST: string;
  beforePhotoUrl: string;
  beforeCapturedAtIST: string;
  afterPhotoUrl: string;
  afterCapturedAtIST: string;
  submittedAtIST: string;
  status: 'Submitted for Warden Approval' | 'Approved' | 'Rejected';
  reviewedAtIST?: string;
  wardenNote?: string;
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
  checkOutTimeIST?: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  faceSnapshotUrl?: string;
}

export interface SubmittedWorkProof {
  id: string;
  taskId: string;
  checkpointTitle: string;
  phase: 'Before Work' | 'After Work';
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
  voiceTicketId?: number;
  voiceIssueStatus?: VoiceIssueStatus;
  workerId?: string;
  hostel?: string;
  nativeText?: string;
}

export interface SubtitleState {
  nativeText: string;
  englishText: string;
  hindiText?: string;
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

export type VoiceIssueStatus = 'Sent to Warden' | 'Seen by Warden' | 'In Progress' | 'Resolved';

export interface VoiceTicket {
  id: number;
  workerId: string;
  workerName: string;
  workerRole: StaffRole;
  hostel: string;
  languageName: string;
  languageCode: string;
  nativeText: string;
  hindiText: string;
  englishText: string;
  audioUrl?: string;
  status: VoiceIssueStatus;
  createdAtIST: string;
  updatedAtIST?: string;
}

export interface ReliefRequestLog {
  id: string;
  staffId: string;
  workerName: string;
  zone: string;
  requestedAtIST: string;
  status: 'Requested' | 'Approved' | 'Rejected';
  reviewedAtIST?: string;
  handoverConfirmed?: boolean;
  handoverBuddyName?: string;
  confirmedAtIST?: string;
}

export type StudentComplaintStatus =
  | 'Pending Warden Review'
  | 'Assigned to Worker'
  | 'Resolved by Worker';

export interface StudentComplaint {
  id: string;
  studentName: string;
  studentRegNo: string;
  hostel: string;
  roomOrArea: string;
  category: StaffRole;
  description: string;
  createdAtIST: string;
  status: StudentComplaintStatus;
  assignedRole?: StaffRole;
  assignedHostel?: string;
  assignedWorkerId?: string;
  wardenNote?: string;
  resolvedAtIST?: string;
}
