export interface SpeechOptions {
  nativeText: string;
  englishText?: string;
  bcp47?: string;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = w.AudioContext || w.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.12, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(880, 0, 0.14);
    playTone(1174.66, 0.11, 0.22);

    setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 600);
  } catch {
    // ignore audio errors
  }
}

export function speakWithWebSpeech({
  nativeText,
  bcp47 = 'hi-IN',
  rate = 0.96,
  onStart,
  onEnd,
}: SpeechOptions): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onStart?.();
    setTimeout(() => onEnd?.(), 1800);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(nativeText);
    const voices = window.speechSynthesis.getVoices() || [];
    const target = bcp47 || 'hi-IN';
    const prefix = target.split('-')[0];

    const matchedVoice = voices.find(
      (v) => v.lang.toLowerCase() === target.toLowerCase() || v.lang.toLowerCase().startsWith(prefix.toLowerCase())
    );

    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    } else {
      const hindiVoice = voices.find(
        (v) => v.lang.toLowerCase() === 'hi-in' || v.lang.toLowerCase().startsWith('hi')
      );
      if (hindiVoice) {
        utterance.voice = hindiVoice;
      }
      utterance.lang = 'hi-IN';
    }

    utterance.rate = rate;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onStart?.();
    setTimeout(() => onEnd?.(), 1800);
  }
}

export interface RecognitionHandle {
  stop: () => void;
}

interface SpeechResultAlternative {
  transcript: string;
}

interface SpeechResultItem {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechResultAlternative;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<SpeechResultItem> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startSpeechRecognition(
  bcp47: string,
  onTranscript: (transcript: string) => void,
  onError: (reason: string) => void,
  onDone: () => void,
  onInterim?: (interimTranscript: string) => void
): RecognitionHandle | null {
  if (typeof window === 'undefined') {
    onError('Speech recognition unavailable');
    return null;
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!RecognitionCtor) {
    onError('Voice input unsupported in this browser. Use quick presets or type below.');
    return null;
  }

  try {
    const recognition = new RecognitionCtor();
    recognition.lang = bcp47 || 'hi-IN';
    recognition.interimResults = Boolean(onInterim);
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const results = event.results;
      if (!results || results.length === 0) return;

      let combined = '';
      let hasFinal = false;
      for (let i = 0; i < results.length; i += 1) {
        const item = results[i];
        const part = item?.[0]?.transcript?.trim() || '';
        if (part) {
          combined = combined ? `${combined} ${part}` : part;
        }
        if (item?.isFinal) {
          hasFinal = true;
        }
      }

      if (!combined) return;

      if (hasFinal || !onInterim) {
        onTranscript(combined);
      } else {
        onInterim(combined);
      }
    };

    recognition.onerror = (event) => {
      onError(event.error === 'not-allowed' ? 'Microphone access blocked' : `Mic error: ${event.error}`);
    };

    recognition.onend = () => {
      onDone();
    };

    recognition.start();
    return {
      stop: () => {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    onError('Could not start microphone recognition.');
    return null;
  }
}
