import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  LogOut,
  Menu,
} from 'lucide-react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { OnboardingScreen } from './components/OnboardingScreen';
import { BiometricLoginScreen } from './components/BiometricLoginScreen';
import { DutyTabScreen } from './components/DutyTabScreen';
import { AttendanceTabScreen } from './components/AttendanceTabScreen';
import { HappeningsTabScreen } from './components/HappeningsTabScreen';
import { ShiftReliefScreen } from './components/ShiftReliefScreen';
import { FeedbackScreen } from './components/FeedbackScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { NotificationDrawer } from './components/NotificationDrawer';
import { PushNotificationBanner } from './components/PushNotificationBanner';
import { AppView, BottomTab } from './types/sahayak';

const VIEW_TITLES: Record<AppView, string> = {
  duty: "Today's Duty",
  attendance: 'Attendance & Leaves',
  happenings: 'Happenings',
  relief: 'Shift Handover & Relief',
  feedback: 'Feedback & Ratings',
  settings: 'Voice & App Settings',
};

const BOTTOM_TABS: Array<{ id: BottomTab; label: string; icon: React.ReactNode }> = [
  { id: 'duty', label: 'Duty', icon: <ClipboardCheck className="w-5 h-5" /> },
  { id: 'attendance', label: 'Attendance', icon: <CalendarCheck2 className="w-5 h-5" /> },
  { id: 'happenings', label: 'Happenings', icon: <CalendarDays className="w-5 h-5" /> },
];

const MobileAppShell: React.FC = () => {
  const {
    workerProfile,
    showOnboardingSuccessId,
    isLoggedIn,
    activeView,
    setBottomTab,
    goBackFromDrawerRoute,
    setIsMenuDrawerOpen,
    setIsNotifDrawerOpen,
    unreadAlertCount,
    lockToDailyCheckIn,
  } = useCampus();

  // Startup guard: force Login if permanent enrollment exists but sessionStorage isSessionActive !== "true"
  useEffect(() => {
    try {
      const hasProfile = Boolean(localStorage.getItem('lpu_worker_profile'));
      const sessionActive = sessionStorage.getItem('isSessionActive') === 'true';
      if ((!hasProfile || !sessionActive) && isLoggedIn) {
        lockToDailyCheckIn();
      }
    } catch {
      if (isLoggedIn) lockToDailyCheckIn();
    }
  }, [isLoggedIn, lockToDailyCheckIn]);

  const hasStoredProfile =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('lpu_worker_profile'));
  const isSessionActive =
    typeof window !== 'undefined' && sessionStorage.getItem('isSessionActive') === 'true';

  const isDrawerSubScreen =
    activeView === 'relief' || activeView === 'feedback' || activeView === 'settings';

  return (
    <div className="min-h-screen w-full bg-slate-200 overflow-x-clip">
      <div className="max-w-[430px] mx-auto min-h-screen bg-[#F8FAFC] shadow-xl relative flex flex-col">
        <PushNotificationBanner />

        {!workerProfile || !hasStoredProfile || showOnboardingSuccessId ? (
          <OnboardingScreen />
        ) : !isLoggedIn || !isSessionActive ? (
          <BiometricLoginScreen />
        ) : (
          <>
            {/* Top Mobile App Header: ☰ (or ← Back) + Title + Logout + 🔔 */}
            <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-light-outline-variant px-3 py-2.5 flex items-center justify-between gap-1.5">
              {isDrawerSubScreen ? (
                <button
                  type="button"
                  onClick={goBackFromDrawerRoute}
                  aria-label="Back to previous tab"
                  className="min-h-[40px] px-2.5 rounded-xl bg-light-surface-container text-light-on-surface font-label text-xs font-bold inline-flex items-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsMenuDrawerOpen(true)}
                  aria-label="Open menu drawer"
                  className="w-10 h-10 rounded-xl bg-light-surface-container text-light-on-surface flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}

              <h1 className="font-title text-sm font-extrabold text-light-on-surface truncate text-center flex-1">
                {VIEW_TITLES[activeView]}
              </h1>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => lockToDailyCheckIn()}
                  aria-label="Logout to biometric check-in"
                  className="min-h-[36px] px-2.5 rounded-xl bg-light-error-container text-light-on-error-container font-label text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsNotifDrawerOpen(true)}
                  aria-label="Open supervisor notifications"
                  className="relative w-10 h-10 rounded-xl bg-light-surface-container text-light-on-surface flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadAlertCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-error text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadAlertCount}
                    </span>
                  )}
                </button>
              </div>
            </header>

            {/* Isolated Single-Purpose Screen Body */}
            <main className="flex-1 p-4 pb-28">
              {activeView === 'duty' && <DutyTabScreen />}
              {activeView === 'attendance' && <AttendanceTabScreen />}
              {activeView === 'happenings' && <HappeningsTabScreen />}
              {activeView === 'relief' && <ShiftReliefScreen />}
              {activeView === 'feedback' && <FeedbackScreen />}
              {activeView === 'settings' && <SettingsScreen />}
            </main>

            {/* Fixed 3-Tab Bottom Navigation Bar */}
            {!isDrawerSubScreen && (
              <nav
                aria-label="Bottom navigation"
                className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-white/95 backdrop-blur-md border-t border-light-outline-variant grid grid-cols-3 h-[64px]"
              >
                {BOTTOM_TABS.map((tab) => {
                  const active = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBottomTab(tab.id)}
                      className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-label font-bold transition-colors cursor-pointer ${
                        active ? 'text-lpu-orange' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </>
        )}

        <HamburgerDrawer />
        <NotificationDrawer />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <CampusProvider>
      <MobileAppShell />
    </CampusProvider>
  );
}
