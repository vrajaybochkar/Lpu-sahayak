import React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  LogOut,
  MessageSquareHeart,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const HamburgerDrawer: React.FC = () => {
  const {
    isMenuDrawerOpen,
    setIsMenuDrawerOpen,
    workerProfile,
    activeAssignedZone,
    todayCheckIn,
    openDrawerRoute,
    completeDailyCheckOut,
    logoutToRegistration,
  } = useCampus();

  if (!isMenuDrawerOpen || !workerProfile) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Worker navigation menu"
      className="fixed inset-0 z-50 flex justify-center bg-dark-surface-container-lowest/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsMenuDrawerOpen(false);
      }}
    >
      <div className="w-full max-w-[430px] h-full flex">
        <aside className="w-[305px] max-w-[85%] h-full bg-white shadow-2xl flex flex-col justify-between border-r border-light-outline-variant overflow-y-auto">
          <div>
            {/* Enrolled Worker Identity Header */}
            <div className="bg-light-inverse-surface text-light-inverse-on-surface p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-lpu-orange">
                  {workerProfile.staffId}
                </span>
                <button
                  type="button"
                  onClick={() => setIsMenuDrawerOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-dark-surface-container-high text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                {workerProfile.referenceFaceUrl && (
                  <img
                    src={workerProfile.referenceFaceUrl}
                    alt={workerProfile.name}
                    className="w-11 h-11 rounded-full object-cover border-2 border-lpu-orange shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-title text-base font-extrabold leading-tight truncate">
                    {workerProfile.name}
                  </p>
                  <p className="font-label text-xs text-dark-on-surface-variant truncate">
                    {workerProfile.role} · {workerProfile.hostel}
                  </p>
                  {activeAssignedZone && (
                    <p className="font-label text-[11px] text-orange-300 truncate">
                      {activeAssignedZone}
                    </p>
                  )}
                </div>
              </div>
              {todayCheckIn?.checkOutTimeIST ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">Checked Out · {todayCheckIn.checkOutTimeIST}</span>
                </div>
              ) : todayCheckIn ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">Checked In · {todayCheckIn.timeIST}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Daily Check-In Pending</span>
                </div>
              )}
            </div>

            {/* Dedicated Worker Sub-Screen Routes */}
            <nav aria-label="Menu routes" className="p-3 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => openDrawerRoute('relief')}
                className="min-h-[48px] w-full px-3.5 rounded-xl hover:bg-apricot-mist text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-3 font-label text-sm font-bold text-light-on-surface">
                  <ShieldAlert className="w-5 h-5 text-lpu-orange" />
                  <span>Shift Handover &amp; Relief</span>
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant" />
              </button>

              <button
                type="button"
                onClick={() => openDrawerRoute('feedback')}
                className="min-h-[48px] w-full px-3.5 rounded-xl hover:bg-apricot-mist text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-3 font-label text-sm font-bold text-light-on-surface">
                  <MessageSquareHeart className="w-5 h-5 text-lpu-orange" />
                  <span>Feedback &amp; Ratings</span>
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant" />
              </button>

              <button
                type="button"
                onClick={() => openDrawerRoute('settings')}
                className="min-h-[48px] w-full px-3.5 rounded-xl hover:bg-apricot-mist text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-3 font-label text-sm font-bold text-light-on-surface">
                  <Settings className="w-5 h-5 text-lpu-orange" />
                  <span>Voice &amp; App Settings</span>
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant" />
              </button>

              <div className="my-1 border-t border-light-outline-variant" />

              <button
                type="button"
                onClick={completeDailyCheckOut}
                className="min-h-[48px] w-full px-3.5 rounded-xl hover:bg-apricot-mist text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-3 font-label text-sm font-bold text-light-on-surface">
                  <LogOut className="w-5 h-5 text-lpu-orange" />
                  <span>
                    {todayCheckIn?.checkOutTimeIST ? 'Daily Check-Out ✓' : 'Daily Check-Out'}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant" />
              </button>
            </nav>
          </div>

          <div className="p-4 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={logoutToRegistration}
              className="min-h-[48px] w-full px-4 rounded-xl bg-light-error-container text-light-on-error-container font-label text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout / Transfer Hostel</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
