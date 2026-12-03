import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Install LPU Sahayak App"
        className="min-h-[38px] px-3 rounded-full bg-apricot-mist text-light-primary border border-lpu-orange/40 font-label text-xs font-bold inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Add to iPhone Home Screen"
          className="min-h-[38px] px-3 rounded-full bg-apricot-mist text-light-primary border border-lpu-orange/40 font-label text-xs font-bold inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform cursor-pointer"
        >
          <Share className="w-3.5 h-3.5" />
          <span>Add App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-container-lowest/80 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-[390px] rounded-2xl bg-light-surface-container-lowest border-t-4 border-lpu-orange p-5 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-base font-bold text-light-on-surface">
                  Install LPU Sahayak on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="w-9 h-9 rounded-full bg-light-surface-container-high flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="font-body text-sm text-light-on-surface-variant leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s bottom bar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for full-screen standalone launch.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] w-full rounded-xl bg-lpu-orange text-light-on-primary-container font-label text-sm font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
