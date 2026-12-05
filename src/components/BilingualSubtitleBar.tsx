import React from 'react';
import { Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const BilingualSubtitleBar: React.FC = () => {
  const { subtitle, speak } = useCampus();
  const hindiLine = subtitle.hindiText || subtitle.nativeText;

  return (
    <section aria-label="Live bilingual Hindi and English voice captions" className="w-full px-1">
      <div className="bg-light-inverse-surface text-light-inverse-on-surface border border-lpu-orange rounded-2xl py-2 px-3 flex items-center justify-between gap-2.5 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
            <span className={`w-1 h-2.5 bg-lpu-orange rounded-full ${subtitle.isSpeaking ? 'wave-bar' : ''}`} />
            <span className={`w-1 h-4 bg-lpu-orange rounded-full ${subtitle.isSpeaking ? 'wave-bar' : ''}`} />
            <span className={`w-1 h-3 bg-lpu-orange rounded-full ${subtitle.isSpeaking ? 'wave-bar' : ''}`} />
            <span className={`w-1 h-4 bg-lpu-orange rounded-full ${subtitle.isSpeaking ? 'wave-bar' : ''}`} />
            <span className={`w-1 h-2 bg-lpu-orange rounded-full ${subtitle.isSpeaking ? 'wave-bar' : ''}`} />
          </div>
          <div className="flex flex-col min-w-0 gap-0.5">
            <p className="font-body text-xs text-light-inverse-on-surface leading-snug line-clamp-2">
              <span className="font-bold text-orange-300 mr-1">HI:</span>
              &ldquo;{hindiLine}&rdquo;
            </p>
            <p className="font-label text-[11px] text-dark-on-surface-variant leading-snug line-clamp-2">
              <span className="font-bold text-emerald-300 mr-1">EN:</span>
              &ldquo;{subtitle.englishText}&rdquo;
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => speak(hindiLine, subtitle.englishText, subtitle.langBcp47)}
          aria-label="Replay voice subtitle"
          className="w-9 h-9 rounded-full bg-dark-surface-container-high text-lpu-orange flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
