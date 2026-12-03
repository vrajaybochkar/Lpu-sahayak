import React from 'react';
import { Award, IndianRupee, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

const DAILY_SHIFT_RATE_INR = 650;
const VERIFIED_CHECKPOINT_BONUS_INR = 100;
const MONTHLY_BONUS_AMOUNT_INR = 2500;
const BONUS_TARGET_SHIFTS = 26;

export const SalaryTabScreen: React.FC = () => {
  const { workerProfile, attendanceLogs, tasks, currentLang, speak } = useCampus();

  if (!workerProfile) return null;

  const workerLogs = attendanceLogs.filter(
    (log) => log.staffId.trim().toLowerCase() === workerProfile.staffId.trim().toLowerCase()
  );

  const presentDays = new Set(workerLogs.map((l) => l.dateKeyIST)).size;
  const verifiedCheckpoints = tasks.filter((t) => t.done).length;

  const shiftEarnings = presentDays * DAILY_SHIFT_RATE_INR;
  const checkpointBonus = verifiedCheckpoints * VERIFIED_CHECKPOINT_BONUS_INR;
  const accruedTotal = shiftEarnings + checkpointBonus;

  const completedShifts = Math.min(BONUS_TARGET_SHIFTS, presentDays);
  const bonusPct = Math.round((completedShifts / BONUS_TARGET_SHIFTS) * 100);

  return (
    <div className="flex flex-col gap-3.5 pb-28">
      {/* Accrued Payout Card */}
      <section
        aria-label="Live accrued payout"
        className="bg-white border border-light-outline-variant rounded-2xl p-5 flex items-center justify-between gap-3 shadow-xs"
      >
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">
            Live Accrued Payout · {workerProfile.staffId}
          </p>
          <p className="font-display text-3xl font-extrabold text-light-on-surface tabular-nums mt-1 inline-flex items-center">
            <IndianRupee className="w-6 h-6 mr-0.5" />
            <span>{accruedTotal.toLocaleString('en-IN')}</span>
          </p>
          <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
            {workerProfile.name} · {workerProfile.role}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            speak(
              `${workerProfile.name} जी, आपकी दर्ज उपस्थिति और ड्यूटी के अनुसार अभी तक की कुल कमाई ${accruedTotal} रुपये है।`,
              `${workerProfile.name}, your accrued payout based on recorded check-ins and duty proofs is ${accruedTotal} rupees.`,
              currentLang.bcp47
            )
          }
          aria-label="Hear salary breakdown"
          className="w-12 h-12 rounded-full bg-apricot-mist border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Real Attendance-Linked Breakdown */}
      <section
        aria-label="Salary calculation breakdown"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <h2 className="font-title text-sm font-bold text-light-on-surface">
          Attendance-Linked Breakdown (Live)
        </h2>

        <div className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant">
              Verified Shift Check-Ins ({presentDays} {presentDays === 1 ? 'day' : 'days'} × ₹
              {DAILY_SHIFT_RATE_INR})
            </span>
            <span className="font-mono font-bold text-light-on-surface tabular-nums">
              +₹{shiftEarnings.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant">
              Verified Photo Duty Proofs ({verifiedCheckpoints} × ₹{VERIFIED_CHECKPOINT_BONUS_INR})
            </span>
            <span className="font-mono font-bold text-on-success-container tabular-nums">
              +₹{checkpointBonus.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="border-t border-light-outline-variant pt-2.5 flex items-center justify-between font-bold">
            <span className="text-light-on-surface">Total Accrued (Current Cycle)</span>
            <span className="font-mono text-base text-light-primary tabular-nums">
              ₹{accruedTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>

      {/* Monthly Attendance Bonus Progress */}
      <section
        aria-label="Attendance bonus eligibility"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-lpu-orange" />
            <h2 className="font-title text-sm font-bold text-light-on-surface">
              Attendance Bonus Progress
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-on-success-container tabular-nums">
            ₹{MONTHLY_BONUS_AMOUNT_INR.toLocaleString('en-IN')} Target
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
          <div
            className="h-full rounded-full bg-lpu-orange transition-all duration-300"
            style={{ width: `${bonusPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs font-label font-semibold text-light-on-surface-variant tabular-nums">
          <span>
            {completedShifts} / {BONUS_TARGET_SHIFTS} Verified Shifts
          </span>
          <span className="text-light-primary font-bold">{bonusPct}% Completed</span>
        </div>
      </section>
    </div>
  );
};
