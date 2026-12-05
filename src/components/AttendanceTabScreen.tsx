import React, { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, MapPin, Mic, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const AttendanceTabScreen: React.FC = () => {
  const {
    workerProfile,
    attendanceLogs,
    todayCheckIn,
    paidLeaveBalance,
    sickLeaveBalance,
    leaveRequests,
    requestVoiceLeave,
    currentLang,
    speak,
  } = useCampus();

  const [leaveType, setLeaveType] = useState<'Paid Leave' | 'Sick Leave'>('Paid Leave');

  if (!workerProfile) return null;

  const workerLogs = attendanceLogs.filter(
    (log) => log.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase()
  );

  const uniqueDatesPresent = new Set(workerLogs.map((l) => l.dateKeyIST)).size;

  return (
    <div className="flex flex-col gap-3.5 pb-28">
      {/* Today's Biometric Check-In Stamp */}
      {todayCheckIn ? (
        <section
          aria-label="Today's biometric check-in record"
          className="bg-success-container border border-success/30 rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold text-on-success-container uppercase">
              Today&apos;s Check-In · {workerProfile.staffId}
            </p>
            <p className="font-title text-sm font-extrabold text-on-success-container truncate">
              {workerProfile.name} · {todayCheckIn.assignedZone}
            </p>
            <p className="font-mono text-[11px] text-on-success-container/90 tabular-nums mt-0.5">
              In: {todayCheckIn.timeIST}
              {todayCheckIn.checkOutTimeIST ? ` · Out: ${todayCheckIn.checkOutTimeIST}` : ''} ·{' '}
              {todayCheckIn.distanceMeters.toLocaleString('en-IN')}m from Main Gate
            </p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-on-success-container shrink-0" />
        </section>
      ) : (
        <section
          aria-label="Today's check-in pending"
          className="bg-warning-container border border-warning/30 rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold text-on-warning-container uppercase">
              Pending Check-In · {workerProfile.staffId}
            </p>
            <p className="font-body text-xs font-semibold text-on-warning-container mt-0.5">
              No biometric face check-in recorded yet for today.
            </p>
          </div>
          <Clock className="w-5 h-5 text-on-warning-container shrink-0" />
        </section>
      )}

      {/* Attendance Summary Card */}
      <section
        aria-label="Recorded attendance summary"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs"
      >
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">
            Verified Check-Ins · {workerProfile.name}
          </p>
          <p className="font-display text-3xl font-extrabold text-light-on-surface tabular-nums mt-0.5">
            {uniqueDatesPresent} {uniqueDatesPresent === 1 ? 'Day' : 'Days'}
          </p>
          <p className="font-body text-xs text-light-on-surface-variant tabular-nums">
            {workerLogs.length} total biometric log{workerLogs.length === 1 ? '' : 's'} saved on device
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            speak(
              `${workerProfile.name} जी, आपकी कुल ${uniqueDatesPresent} दिन की बायोमेट्रिक उपस्थिति दर्ज है।`,
              `${workerProfile.name}, you have ${uniqueDatesPresent} verified attendance day(s) recorded.`,
              currentLang.bcp47
            )
          }
          aria-label="Hear attendance summary"
          className="w-11 h-11 rounded-full bg-apricot-mist border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Real Check-In History Log */}
      <section
        aria-label="Biometric attendance log"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-4 h-4 text-light-primary" />
            <h2 className="font-title text-sm font-bold text-light-on-surface">
              Biometric Check-In Log
            </h2>
          </div>
          <span className="font-mono text-[11px] font-bold text-light-on-surface-variant tabular-nums">
            {workerLogs.length} Entries
          </span>
        </div>

        {workerLogs.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-low border border-dashed border-light-outline-variant p-4 text-center">
            <p className="font-body text-xs text-light-on-surface-variant">
              No attendance check-ins recorded yet. Your daily GPS + Face scans will appear here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {workerLogs.map((log) => (
              <article
                key={log.id}
                className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {log.faceSnapshotUrl ? (
                    <img
                      src={log.faceSnapshotUrl}
                      alt={log.workerName}
                      className="w-10 h-10 rounded-full object-cover border border-success/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-title text-xs font-bold text-light-on-surface truncate">
                      {log.dateLabelIST} · {log.checkOutTimeIST ? 'Checked In & Out' : 'Present'}
                    </p>
                    <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums truncate">
                      In: {log.timeIST}
                      {log.checkOutTimeIST ? ` · Out: ${log.checkOutTimeIST}` : ''}
                    </p>
                    <p className="font-label text-[11px] text-light-on-surface-variant inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-lpu-orange shrink-0" />
                      <span>
                        {log.assignedZone} ({log.distanceMeters}m)
                      </span>
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-bold shrink-0">
                  {log.checkOutTimeIST ? 'Completed' : 'Verified'}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Remaining Leave Balance */}
      <section aria-label="Remaining leave balance" className="grid grid-cols-2 gap-2.5">
        <div className="bg-white border border-light-outline-variant rounded-2xl p-3.5">
          <p className="font-label text-xs font-semibold text-light-on-surface-variant">
            Paid Leave Balance
          </p>
          <p className="font-display text-2xl font-extrabold text-light-on-surface tabular-nums mt-1">
            {paidLeaveBalance} Days
          </p>
        </div>
        <div className="bg-white border border-light-outline-variant rounded-2xl p-3.5">
          <p className="font-label text-xs font-semibold text-light-on-surface-variant">
            Sick Leave Balance
          </p>
          <p className="font-display text-2xl font-extrabold text-light-on-surface tabular-nums mt-1">
            {sickLeaveBalance} Days
          </p>
        </div>
      </section>

      {/* 1-Tap Voice Leave Request */}
      <section
        aria-label="Voice leave request"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <p className="font-title text-sm font-bold text-light-on-surface">
          1-Tap Voice Leave Request
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setLeaveType('Paid Leave')}
            className={`min-h-[40px] rounded-xl font-label text-xs font-bold border cursor-pointer ${
              leaveType === 'Paid Leave'
                ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
                : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            Paid Leave
          </button>
          <button
            type="button"
            onClick={() => setLeaveType('Sick Leave')}
            className={`min-h-[40px] rounded-xl font-label text-xs font-bold border cursor-pointer ${
              leaveType === 'Sick Leave'
                ? 'bg-apricot-mist border-lpu-orange text-light-on-surface'
                : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            Sick Leave
          </button>
        </div>

        <button
          type="button"
          onClick={() => requestVoiceLeave(leaveType, 'Requested via Sahayak Voice')}
          className="min-h-[52px] w-full px-4 rounded-2xl bg-lpu-orange text-light-on-primary-container font-label text-sm font-extrabold inline-flex items-center justify-center gap-2 active:scale-95 transition-transform cursor-pointer"
        >
          <Mic className="w-5 h-5" />
          <span>Request {leaveType} by Voice</span>
        </button>

        {leaveRequests.length > 0 && (
          <div className="flex flex-col gap-1.5 pt-1 border-t border-light-outline-variant">
            {leaveRequests.slice(0, 5).map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-2 text-xs py-1"
              >
                <div className="min-w-0">
                  <p className="font-label font-bold text-light-on-surface truncate">
                    {req.type} · {req.dateLabel}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant truncate">{req.reason}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-bold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
