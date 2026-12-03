import React from 'react';
import { Award, IndianRupee, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const SalaryTabScreen: React.FC = () => {
  const { worker, attendanceDays, tasks, currentLang, speak } = useCampus();

  const presentDays = attendanceDays.filter((d) => d.status === 'present').length;
  const unpaidAbsentDays = attendanceDays.filter((d) => d.status === 'absent').length;
  const completedExtraTasks = tasks.filter((t) => t.done).length;

  const basePay = worker.baseSalary;
  const overtimePay = worker.overtimePay + completedExtraTasks * 150;
  const unpaidDeduction = unpaidAbsentDays * 600;
  const netPayable = basePay + overtimePay - unpaidDeduction;

  const bonusTargetShifts = 26;
  const completedShifts = Math.min(bonusTargetShifts, presentDays + 4);
  const bonusPct = Math.round((completedShifts / bonusTargetShifts) * 100);

  return (
    <div className="flex flex-col gap-3.5 pb-28">
      {/* Net Payable Card */}
      <section
        aria-label="Monthly net payable salary"
        className="bg-white border border-light-outline-variant rounded-2xl p-5 flex items-center justify-between gap-3 shadow-xs"
      >
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">
            Estimated Net Salary · {worker.uid}
          </p>
          <p className="font-display text-3xl font-extrabold text-light-on-surface tabular-nums mt-1 inline-flex items-center">
            <IndianRupee className="w-6 h-6 mr-0.5" />
            <span>{netPayable.toLocaleString('en-IN')}</span>
          </p>
          <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
            {worker.name} · {worker.role}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            speak(
              `${worker.name} जी, इस महीने आपका कुल अनुमानित वेतन ${netPayable} रुपये है।`,
              `${worker.name}, your estimated net salary this month is ${netPayable} rupees.`,
              currentLang.bcp47
            )
          }
          aria-label="Hear salary breakdown"
          className="w-12 h-12 rounded-full bg-apricot-mist border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Salary Breakdown */}
      <section
        aria-label="Salary calculation breakdown"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <h2 className="font-title text-sm font-bold text-light-on-surface">
          Attendance-Linked Breakdown
        </h2>

        <div className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant">Base Monthly Pay ({presentDays} days)</span>
            <span className="font-mono font-bold text-light-on-surface tabular-nums">
              +₹{basePay.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant">
              Overtime &amp; Duty Checkpoints ({completedExtraTasks} verified)
            </span>
            <span className="font-mono font-bold text-on-success-container tabular-nums">
              +₹{overtimePay.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant">
              Unpaid Leaves ({unpaidAbsentDays} day)
            </span>
            <span className="font-mono font-bold text-light-error tabular-nums">
              −₹{unpaidDeduction.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="border-t border-light-outline-variant pt-2.5 flex items-center justify-between font-bold">
            <span className="text-light-on-surface">Net Payable</span>
            <span className="font-mono text-base text-light-primary tabular-nums">
              ₹{netPayable.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>

      {/* Festival Bonus Eligibility Progress Bar */}
      <section
        aria-label="Festival bonus eligibility"
        className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-lpu-orange" />
            <h2 className="font-title text-sm font-bold text-light-on-surface">
              Festival Bonus Eligibility
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-on-success-container tabular-nums">
            ₹{worker.festivalBonus.toLocaleString('en-IN')} Bonus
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
            {completedShifts} / {bonusTargetShifts} Shifts Completed
          </span>
          <span className="text-light-primary font-bold">{bonusPct}% Qualified</span>
        </div>
      </section>
    </div>
  );
};
