import React, { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Mic, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { AttendanceDay } from '../types/sahayak';

export const AttendanceTabScreen: React.FC = () => {
  const {
    worker,
    attendanceTimeIST,
    gpsState,
    attendanceDays,
    paidLeaveBalance,
    sickLeaveBalance,
    leaveRequests,
    requestVoiceLeave,
    currentLang,
    speak,
  } = useCampus();

  const [selectedDay, setSelectedDay] = useState<AttendanceDay | null>(null);
  const [leaveType, setLeaveType] = useState<'Paid Leave' | 'Sick Leave'>('Paid Leave');

  const presentCount = attendanceDays.filter((d) => d.status === 'present').length;
  const workingCount = attendanceDays.filter((d) => d.status !== 'off').length;
  const pct = worker.attendancePercent.toFixed(1);

  const dayStyle = (day: AttendanceDay) => {
    if (day.status === 'present') return 'bg-success-container text-on-success-container border-success/30';
    if (day.status === 'absent') return 'bg-light-error-container text-light-on-error-container border-light-error/30';
    if (day.status === 'leave') return 'bg-warning-container text-on-warning-container border-warning/30';
    return 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant';
  };

  return (
    <div className="flex flex-col gap-3.5 pb-28">
      {/* Today's Biometric Check-In Stamp */}
      {attendanceTimeIST && (
        <section
          aria-label="Today's biometric check-in record"
          className="bg-success-container border border-success/30 rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold text-on-success-container uppercase">
              Today&apos;s Check-In · {worker.uid}
            </p>
            <p className="font-title text-sm font-extrabold text-on-success-container truncate">
              {worker.name} · {worker.assignedZone}
            </p>
            <p className="font-mono text-[11px] text-on-success-container/90 tabular-nums mt-0.5">
              {attendanceTimeIST} · {gpsState.distanceMeters.toLocaleString('en-IN')}m from Main Gate
            </p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-on-success-container shrink-0" />
        </section>
      )}

      {/* Monthly Attendance Percentage Card */}
      <section
        aria-label="Monthly attendance percentage"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs"
      >
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">
            Monthly Attendance · {worker.name}
          </p>
          <p className="font-display text-3xl font-extrabold text-light-on-surface tabular-nums mt-0.5">
            {pct}%
          </p>
          <p className="font-body text-xs text-light-on-surface-variant tabular-nums">
            {presentCount} / {workingCount} Working Days Present
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            speak(
              `${worker.name} जी, इस महीने आपकी उपस्थिति ${pct} प्रतिशत है।`,
              `${worker.name}, your monthly attendance is ${pct} percent (${presentCount} of ${workingCount} days).`,
              currentLang.bcp47
            )
          }
          aria-label="Hear attendance summary"
          className="w-11 h-11 rounded-full bg-apricot-mist border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Present / Absent Calendar */}
      <section
        aria-label="Monthly attendance calendar"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-4 h-4 text-light-primary" />
            <h2 className="font-title text-sm font-bold text-light-on-surface">
              Attendance Calendar
            </h2>
          </div>
          <span className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Tap day for details
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {attendanceDays.map((d) => (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`h-10 rounded-xl border font-mono text-xs font-bold tabular-nums flex items-center justify-center active:scale-95 cursor-pointer ${dayStyle(
                d
              )} ${selectedDay?.day === d.day ? 'ring-2 ring-lpu-orange' : ''}`}
            >
              {d.day}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-label font-semibold text-light-on-surface-variant pt-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-success" /> Present
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-warning" /> Paid Leave
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-light-error" /> Absent
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" /> Off
          </span>
        </div>

        {selectedDay && (
          <p className="rounded-xl bg-light-surface-container px-3 py-2 font-label text-xs font-semibold text-light-on-surface">
            Day {selectedDay.day}: <span className="capitalize">{selectedDay.status}</span>
            {selectedDay.note ? ` · ${selectedDay.note}` : ''}
          </p>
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
            {leaveRequests.slice(0, 3).map((req) => (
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
