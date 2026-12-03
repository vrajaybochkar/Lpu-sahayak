import React from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  IndianRupee,
  Menu,
} from 'lucide-react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { OnboardingScreen } from './components/OnboardingScreen';
import { BiometricLoginScreen } from './components/BiometricLoginScreen';
import { DutyTabScreen } from './components/DutyTabScreen';
import { AttendanceTabScreen } from './components/AttendanceTabScreen';
import { SalaryTabScreen } from './components/SalaryTabScreen';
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
  salary: 'Salary & Bonus',
  happenings: 'Happenings',
  relief: 'Shift Handover & Relief',
  feedback: 'Feedback & Ratings',
  settings: 'Voice & App Settings',
};

const BOTTOM_TABS: Array<{ id: BottomTab; label: string; icon: React.ReactNode }> = [
  { id: 'duty', label: 'Duty', icon: <ClipboardCheck className="w-5 h-5" /> },
  { id: 'attendance', label: 'Attendance', icon: <CalendarCheck2 className="w-5 h-5" /> },
  { id: 'salary', label: 'Salary', icon: <IndianRupee className="w-5 h-5" /> },
  { id: 'happenings', label: 'Happenings', icon: <CalendarDays className="w-5 h-5" /> },
];

const MobileAppShell: React.FC = () => {
  const {
    workerProfile,
    isLoggedIn,
    activeView,
    setBottomTab,
    goBackFromDrawerRoute,
    setIsMenuDrawerOpen,
    setIsNotifDrawerOpen,
    unreadAlertCount,
  } = useCampus();

  const isDrawerSubScreen =
    activeView === 'relief' || activeView === 'feedback' || activeView === 'settings';

  return (
    <div className="min-h-screen w-full bg-slate-200 overflow-x-clip">
      <div className="max-w-[430px] mx-auto min-h-screen bg-[#F8FAFC] shadow-xl relative flex flex-col">
        <PushNotificationBanner />

        {!workerProfile ? (
          <OnboardingScreen />
        ) : !isLoggedIn ? (
          <BiometricLoginScreen />
        ) : (
          <>
            {/* Top Mobile App Header: ☰ (or ← Back) + Title + 🔔 */}
            <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-light-outline-variant px-3.5 py-2.5 flex items-center justify-between gap-2">
              {isDrawerSubScreen ? (
                <button
                  type="button"
                  onClick={goBackFromDrawerRoute}
                  aria-label="Back to previous tab"
                  className="min-h-[42px] px-2.5 rounded-xl bg-light-surface-container text-light-on-surface font-label text-xs font-bold inline-flex items-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsMenuDrawerOpen(true)}
                  aria-label="Open menu drawer"
                  className="w-11 h-11 rounded-xl bg-light-surface-container text-light-on-surface flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}

              <h1 className="font-title text-base font-extrabold text-light-on-surface truncate text-center flex-1">
                {VIEW_TITLES[activeView]}
              </h1>

              <button
                type="button"
                onClick={() => setIsNotifDrawerOpen(true)}
                aria-label="Open supervisor notifications"
                className="relative w-11 h-11 rounded-xl bg-light-surface-container text-light-on-surface flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-light-error text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadAlertCount}
                  </span>
                )}
              </button>
            </header>

            {/* Isolated Single-Purpose Screen Body */}
            <main className="flex-1 p-4 pb-28">
              {activeView === 'duty' && <DutyTabScreen />}
              {activeView === 'attendance' && <AttendanceTabScreen />}
              {activeView === 'salary' && <SalaryTabScreen />}
              {activeView === 'happenings' && <HappeningsTabScreen />}
              {activeView === 'relief' && <ShiftReliefScreen />}
              {activeView === 'feedback' && <FeedbackScreen />}
              {activeView === 'settings' && <SettingsScreen />}
            </main>

            {/* Fixed Bottom Navigation Bar */}
            {!isDrawerSubScreen && (
              <nav
                aria-label="Bottom navigation"
                className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-white/95 backdrop-blur-md border-t border-light-outline-variant grid grid-cols-4 h-[64px]"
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
