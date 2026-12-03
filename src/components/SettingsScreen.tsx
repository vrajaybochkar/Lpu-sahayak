import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  CloudOff,
  Gauge,
  Languages,
  RefreshCw,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { INDIAN_LANGUAGES } from '../data/sahayakData';
import { useCampus } from '../context/CampusContext';
import { PWAInstallButton } from './PWAInstallButton';

const SPEED_OPTIONS = [
  { label: 'Slow (0.85x)', value: 0.85 },
  { label: 'Normal (0.96x)', value: 0.96 },
  { label: 'Fast (1.15x)', value: 1.15 },
];

export const SettingsScreen: React.FC = () => {
  const {
    workerProfile,
    activeAssignedZone,
    resetWorkerOnboarding,
    currentLang,
    selectLanguage,
    speechSpeed,
    setSpeechSpeed,
    soundEnabled,
    setSoundEnabled,
    isOffline,
    offlineQueueCount,
    toggleOfflineMode,
    speak,
  } = useCampus();

  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Indian Languages Selector */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Languages className="w-5 h-5 text-light-primary" />
          <div>
            <h2 className="font-title text-sm font-bold text-light-on-surface">
              Voice Language ({INDIAN_LANGUAGES.length} Languages)
            </h2>
            <p className="font-label text-[11px] text-light-on-surface-variant">
              Default: Hindi (hi-IN) · Automatic fallback enabled
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {INDIAN_LANGUAGES.map((lang) => {
            const active = lang.code === currentLang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => selectLanguage(lang.code)}
                className={`min-h-[54px] px-3 py-2 rounded-xl border-2 text-left flex flex-col justify-center cursor-pointer ${
                  active
                    ? 'bg-apricot-mist border-lpu-orange'
                    : 'bg-light-surface-container-low border-light-outline-variant'
                }`}
              >
                <span className="font-title text-sm font-bold text-light-on-surface leading-tight">
                  {lang.native}
                </span>
                <span className="font-label text-[11px] text-light-on-surface-variant">
                  {lang.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Speech Speed Selector */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-light-primary" />
            <h2 className="font-title text-sm font-bold text-light-on-surface">Speech Speed</h2>
          </div>
          <button
            type="button"
            onClick={() => speak(currentLang.greeting, currentLang.engGreeting, currentLang.bcp47)}
            className="text-xs font-bold text-light-primary inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Test Voice</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSpeechSpeed(opt.value)}
              className={`min-h-[42px] px-2 rounded-xl border font-label text-xs font-bold cursor-pointer ${
                speechSpeed === opt.value
                  ? 'bg-light-primary text-white border-light-primary'
                  : 'bg-light-surface-container text-light-on-surface border-light-outline-variant'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Notification Sound & Offline Sync */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {soundEnabled ? (
              <Bell className="w-5 h-5 text-lpu-orange" />
            ) : (
              <VolumeX className="w-5 h-5 text-light-on-surface-variant" />
            )}
            <div>
              <p className="font-title text-sm font-bold text-light-on-surface">
                Notification Alert Chime
              </p>
              <p className="font-body text-xs text-light-on-surface-variant">
                Play tone before supervisor voice alert
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`min-h-[38px] px-3.5 rounded-full font-label text-xs font-bold cursor-pointer ${
              soundEnabled
                ? 'bg-success-container text-on-success-container'
                : 'bg-light-surface-container text-light-on-surface-variant'
            }`}
          >
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>

        <div className="border-t border-light-outline-variant pt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isOffline ? (
              <CloudOff className="w-5 h-5 text-warning" />
            ) : (
              <Cloud className="w-5 h-5 text-success" />
            )}
            <div>
              <p className="font-title text-sm font-bold text-light-on-surface">Offline Sync Mode</p>
              <p className="font-body text-xs text-light-on-surface-variant">
                {isOffline
                  ? `Offline · ${offlineQueueCount} queued update(s)`
                  : 'Online · Auto-sync active'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleOfflineMode}
            className={`min-h-[38px] px-3.5 rounded-full font-label text-xs font-bold cursor-pointer ${
              isOffline
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container'
            }`}
          >
            {isOffline ? 'Go Online' : 'Test Offline'}
          </button>
        </div>

        <div className="border-t border-light-outline-variant pt-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-title text-sm font-bold text-light-on-surface">Install Mobile App</p>
            <p className="font-body text-xs text-light-on-surface-variant">
              Add LPU Sahayak to home screen
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      {/* Enrolled Worker Profile & Switch Account */}
      {workerProfile && (
        <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            {workerProfile.referenceFaceUrl ? (
              <img
                src={workerProfile.referenceFaceUrl}
                alt={workerProfile.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-lpu-orange shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-apricot-mist text-light-primary flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold text-light-primary uppercase">
                Enrolled Device Profile · {workerProfile.staffId}
              </p>
              <p className="font-title text-sm font-extrabold text-light-on-surface truncate">
                {workerProfile.name}
              </p>
              <p className="font-body text-xs text-light-on-surface-variant truncate">
                {workerProfile.role} · {activeAssignedZone || 'Assigned by Warden'}
              </p>
            </div>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] w-full px-4 rounded-xl bg-light-error-container text-light-on-error-container font-label text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reset / Switch Worker</span>
            </button>
          ) : (
            <div className="rounded-xl bg-light-error-container/70 border border-light-error/30 p-3 flex flex-col gap-2">
              <p className="font-body text-xs font-semibold text-light-on-error-container">
                Clear {workerProfile.name}&apos;s enrollment from this device and open Worker
                Registration?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] rounded-xl bg-white border border-light-outline-variant font-label text-xs font-bold text-light-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    resetWorkerOnboarding();
                  }}
                  className="min-h-[38px] rounded-xl bg-light-error text-white font-label text-xs font-bold cursor-pointer"
                >
                  Confirm Switch
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
