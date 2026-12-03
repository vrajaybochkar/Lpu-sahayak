import React from 'react';
import { CheckCircle2, Clock, ShieldAlert, UserCheck, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const ShiftReliefScreen: React.FC = () => {
  const {
    workerProfile,
    workerSchedule,
    activeAssignedZone,
    activeRelief,
    reliefLogs,
    requestRelief,
    confirmHandover,
    currentLang,
    speak,
  } = useCampus();

  if (!workerProfile) return null;

  const assignedLocation = activeAssignedZone || 'LPU Campus';
  const shiftTime = workerSchedule?.shiftTime || '06:00 AM - 02:00 PM IST';
  const reliefRequested = Boolean(activeRelief && activeRelief.status === 'Requested');
  const handoverConfirmed = Boolean(
    activeRelief && activeRelief.status === 'Handover Confirmed'
  );

  const statusText = handoverConfirmed
    ? `Handover confirmed at ${activeRelief?.confirmedAtIST || ''}`
    : reliefRequested
    ? `Sent to Warden at ${activeRelief?.requestedAtIST || ''}`
    : 'No active relief request';

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Current Post Card */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">Assigned Post</p>
          <h2 className="font-title text-base font-extrabold text-light-on-surface mt-0.5">
            {assignedLocation}
          </h2>
          <p className="font-mono text-xs text-light-on-surface-variant tabular-nums mt-0.5">
            {shiftTime}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            speak(
              `${workerProfile.name} जी, आपका कार्य क्षेत्र ${assignedLocation} है। स्थिति: ${statusText}`,
              `${workerProfile.name}, assigned post ${assignedLocation}. Status: ${statusText}`,
              currentLang.bcp47
            )
          }
          aria-label="Hear relief status"
          className="w-11 h-11 rounded-full bg-apricot-mist text-light-primary border border-light-outline-variant flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </section>

      {/* Relief Dispatch & Handover Card */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              handoverConfirmed
                ? 'bg-success-container text-on-success-container'
                : reliefRequested
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-apricot-mist text-light-primary'
            }`}
          >
            {handoverConfirmed ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <UserCheck className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-label text-xs font-semibold text-light-on-surface-variant">
              Shift Relief Coordination
            </p>
            <h3 className="font-title text-base font-bold text-light-on-surface">
              {handoverConfirmed
                ? 'Handover Completed'
                : reliefRequested
                ? 'Relief Requested with Warden'
                : 'Hostel Warden Dispatch Desk'}
            </h3>
            <p className="font-body text-xs text-light-on-surface-variant inline-flex items-center gap-1 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
              <span>{statusText}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            disabled={reliefRequested}
            onClick={requestRelief}
            className={`min-h-[52px] w-full px-4 rounded-xl font-label text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
              reliefRequested
                ? 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                : 'bg-light-error text-white active:scale-95 cursor-pointer'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span>
              {reliefRequested ? 'Relief Request Sent ✓' : 'Request Shift Relief from Warden'}
            </span>
          </button>

          {reliefRequested && !handoverConfirmed && (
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

      {/* Relief History */}
      {reliefLogs.length > 0 && (
        <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs">
          <h3 className="font-title text-sm font-bold text-light-on-surface">
            Relief Request History
          </h3>
          {reliefLogs.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-title text-xs font-bold text-light-on-surface truncate">
                  {item.zone} · {item.staffId}
                </p>
                <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                  {item.requestedAtIST}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full font-label text-[11px] font-bold shrink-0 ${
                  item.status === 'Handover Confirmed'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
