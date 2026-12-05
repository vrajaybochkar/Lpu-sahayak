import React from 'react';
import { CheckCheck, Mic, Volume2, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const NotificationDrawer: React.FC = () => {
  const {
    isNotifDrawerOpen,
    setIsNotifDrawerOpen,
    workerProfile,
    alerts,
    voiceTickets,
    unreadAlertCount,
    replayAlertVoice,
    markAllAlertsRead,
    currentLang,
  } = useCampus();

  if (!isNotifDrawerOpen) return null;

  const myTickets = workerProfile
    ? voiceTickets.filter((t) => t.workerId === workerProfile.staffId)
    : voiceTickets;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supervisor messages and issue status"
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
              {unreadAlertCount > 0
                ? `${unreadAlertCount} unread supervisor message(s)`
                : 'Messages from Supervisor & Warden issue updates'}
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

        {/* Chronological Supervisor Messages + Mic Issue Statuses */}
        <div className="flex flex-col gap-3 overflow-y-auto pr-0.5">
          {/* Supervisor Messages Section */}
          <div className="flex flex-col gap-2">
            {alerts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-light-outline-variant bg-light-surface-container-low p-4 text-center">
                <p className="font-body text-xs text-light-on-surface-variant">
                  No messages from your Supervisor yet.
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
                      <span className="font-mono text-[11px] font-bold text-light-primary uppercase truncate">
                        {alert.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {alert.voiceIssueStatus && (
                          <span
                            className={`px-2 py-0.5 rounded-full font-label text-[10px] font-bold ${
                              alert.voiceIssueStatus === 'Resolved'
                                ? 'bg-success-container text-on-success-container'
                                : alert.voiceIssueStatus === 'In Progress' ||
                                  alert.voiceIssueStatus === 'Seen by Warden'
                                ? 'bg-apricot-mist text-light-primary'
                                : 'bg-warning-container text-on-warning-container'
                            }`}
                          >
                            {alert.voiceIssueStatus}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-light-on-surface-variant tabular-nums">
                          {alert.timestampIST}
                        </span>
                      </div>
                    </div>

                    <p className="font-body text-xs font-bold text-light-on-surface leading-snug">
                      <strong className="text-light-primary">HI:</strong> {nativeLine}
                    </p>
                    <p className="font-body text-xs text-light-on-surface-variant leading-snug">
                      <strong className="text-light-on-surface">EN:</strong> {alert.englishText}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                        {alert.voiceIssueStatus
                          ? `Status: ${alert.voiceIssueStatus}`
                          : alert.read
                          ? 'Heard / Read'
                          : 'New Message'}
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

          {/* Legacy Voice Issues not yet linked to Supervisor Alerts */}
          {myTickets.some((t) => !alerts.some((a) => a.voiceTicketId === t.id)) && (
            <section className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
              <div className="flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-lpu-orange" />
                <h3 className="font-title text-xs font-extrabold text-light-on-surface uppercase tracking-wide">
                  Earlier Voice Issues Sent to Warden
                </h3>
              </div>

              {myTickets
                .filter((t) => !alerts.some((a) => a.voiceTicketId === t.id))
                .map((t) => (
                  <article
                    key={t.id}
                    className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-light-primary">
                        Issue #{t.id} · {t.workerId} · {t.hostel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label text-[10px] font-bold ${
                          t.status === 'Resolved'
                            ? 'bg-success-container text-on-success-container'
                            : t.status === 'In Progress' || t.status === 'Seen by Warden'
                            ? 'bg-apricot-mist text-light-primary'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-light-on-surface-variant">
                      {t.updatedAtIST || t.createdAtIST}
                    </p>
                    <p className="font-body text-xs text-light-on-surface">
                      <strong className="text-light-primary">HI:</strong> {t.hindiText}
                    </p>
                    <p className="font-body text-xs text-light-on-surface-variant">
                      <strong className="text-light-on-surface">EN:</strong> {t.englishText}
                    </p>
                  </article>
                ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
