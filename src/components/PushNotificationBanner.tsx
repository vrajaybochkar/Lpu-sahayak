import React from 'react';
import { Volume2, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const PushNotificationBanner: React.FC = () => {
  const { activeToastAlert, dismissToastAlert, replayAlertVoice } = useCampus();

  if (!activeToastAlert) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed top-2 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] max-w-[414px] z-50 transition-all duration-300 ease-out"
    >
      <div className="bg-light-inverse-surface text-light-inverse-on-surface border border-lpu-orange rounded-2xl p-3.5 shadow-2xl flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="LPU Sahayak"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold text-lpu-orange tracking-wide uppercase">
                SUPERVISOR ALERT · Now (IST)
              </p>
              <p className="font-body text-sm font-bold text-white leading-snug mt-0.5">
                {activeToastAlert.englishText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissToastAlert}
            aria-label="Dismiss notification"
            className="w-7 h-7 rounded-full bg-dark-surface-container-high text-dark-on-surface flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pl-11">
          <button
            type="button"
            onClick={() => replayAlertVoice(activeToastAlert)}
            className="min-h-[34px] px-3 rounded-full bg-lpu-orange text-light-on-primary-container font-label text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Replay Voice</span>
          </button>
          <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
            {activeToastAlert.timestampIST}
          </span>
        </div>
      </div>
    </div>
  );
};
