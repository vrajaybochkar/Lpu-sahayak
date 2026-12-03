import React from 'react';
import { BellRing, CheckCheck, Volume2, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const NotificationDrawer: React.FC = () => {
  const {
    isNotifDrawerOpen,
    setIsNotifDrawerOpen,
    alerts,
    unreadAlertCount,
    triggerPushAlert,
    replayAlertVoice,
    markAllAlertsRead,
    currentLang,
  } = useCampus();

  if (!isNotifDrawerOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supervisor notifications"
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center bg-dark-surface-container-lowest/75 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsNotifDrawerOpen(false);
      }}
    >
      <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-b-3xl sm:rounded-t-none border-t-4 sm:border-t-0 sm:border-b-4 border-lpu-orange p-5 shadow-2xl max-h-[85vh] flex flex-col gap-3.5">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-title text-base font-extrabold text-light-on-surface">
              Supervisor Alerts ({alerts.length})
            </h2>
            <p className="font-label text-xs text-light-on-surface-variant">
              {unreadAlertCount > 0 ? `${unreadAlertCount} unread broadcast(s)` : 'All alerts read'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {unreadAlertCount > 0 && (
              <button
                type="button"
                onClick={markAllAlertsRead}
                className="min-h-[34px] px-2.5 rounded-full bg-light-surface-container text-light-on-surface font-label text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark read</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsNotifDrawerOpen(false)}
              aria-label="Close notifications"
              className="w-9 h-9 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Demo Trigger */}
        <button
          type="button"
          onClick={triggerPushAlert}
          className="min-h-[44px] w-full px-4 rounded-xl bg-apricot-mist border border-lpu-orange/50 text-light-primary font-label text-xs font-extrabold inline-flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
        >
          <BellRing className="w-4 h-4" />
          <span>Test Push Alert (Chime + {currentLang.native} Voice)</span>
        </button>

        {/* Chronological Alert Log */}
        <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-light-outline-variant bg-light-surface-container-low p-5 text-center">
              <p className="font-body text-xs text-light-on-surface-variant">
                No supervisor alerts or broadcasts yet. Tap &ldquo;Test Push Alert&rdquo; above to
                preview voice alerts.
              </p>
            </div>
          ) : (
            alerts.map((alert) => {
            const nativeLine =
              alert.translations[currentLang.code] || alert.translations.hi || alert.englishText;
            return (
              <article
                key={alert.id}
                className={`rounded-2xl border p-3.5 flex flex-col gap-2 ${
                  alert.read
                    ? 'bg-light-surface-container-low border-light-outline-variant'
                    : 'bg-apricot-mist/50 border-lpu-orange/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-light-primary uppercase">
                    {alert.title}
                  </span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                    {alert.timestampIST}
                  </span>
                </div>

                <p className="font-body text-xs font-bold text-light-on-surface leading-snug">
                  {alert.englishText}
                </p>
                <p className="font-body text-xs text-light-on-surface-variant leading-snug">
                  {nativeLine}
                </p>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    {alert.read ? 'Heard / Read' : 'New Broadcast'}
                  </span>
                  <button
                    type="button"
                    onClick={() => replayAlertVoice(alert)}
                    className="min-h-[34px] px-3 rounded-full bg-light-primary text-white font-label text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
