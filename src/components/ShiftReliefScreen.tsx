import React from 'react';
import { CheckCircle2, Clock, ShieldAlert, UserCheck, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const ShiftReliefScreen: React.FC = () => {
  const {
    worker,
    reliefRequested,
    reliefHandoverConfirmed,
    reliefEtaText,
    requestRelief,
    confirmHandover,
    currentLang,
    speak,
  } = useCampus();

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Current Post Card */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">Assigned Post</p>
          <h2 className="font-title text-base font-extrabold text-light-on-surface mt-0.5">
            {worker.area}
          </h2>
          <p className="font-mono text-xs text-light-on-surface-variant tabular-nums mt-0.5">
            {worker.shiftTime}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            speak(
              `रिलीफ साथी ${worker.buddyName} आपके पास उपलब्ध हैं।`,
              `Relief buddy ${worker.buddyName} status: ${reliefEtaText}`,
              currentLang.bcp47
            )
          }
          aria-label="Hear relief status"
          className="w-11 h-11 rounded-full bg-apricot-mist text-light-primary border border-light-outline-variant flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Relief Buddy & Live ETA Card */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              reliefHandoverConfirmed
                ? 'bg-success-container text-on-success-container'
                : reliefRequested
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-apricot-mist text-light-primary'
            }`}
          >
            {reliefHandoverConfirmed ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <UserCheck className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-label text-xs font-semibold text-light-on-surface-variant">
              Assigned Relief Partner
            </p>
            <h3 className="font-title text-base font-bold text-light-on-surface">
              {worker.buddyName}
            </h3>
            <p className="font-body text-xs text-light-on-surface-variant inline-flex items-center gap-1 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
              <span>{reliefEtaText}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            disabled={reliefRequested || reliefHandoverConfirmed}
            onClick={requestRelief}
            className={`min-h-[52px] w-full px-4 rounded-xl font-label text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
              reliefRequested || reliefHandoverConfirmed
                ? 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                : 'bg-light-error text-white active:scale-95 cursor-pointer'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span>{reliefRequested ? 'Relief Dispatched ✓' : 'Request Relief Guard / Helper'}</span>
          </button>

          {reliefRequested && !reliefHandoverConfirmed && (
            <button
              type="button"
              onClick={confirmHandover}
              className="min-h-[52px] w-full px-4 rounded-xl bg-success text-white font-label text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Confirm Shift Handover</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
