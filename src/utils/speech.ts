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
  continuous?: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<SpeechResultItem> }) => void) | null;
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

export interface ContinuousSpeechUpdate {
  finalizedText: string;
  interimText: string;
  combinedText: string;
}

export interface ContinuousRecognitionHandle {
  stop: () => void;
}

export function startContinuousSpeechRecognition(params: {
  bcp47: string;
  initialText?: string;
  onUpdate: (update: ContinuousSpeechUpdate) => void;
  onError: (reason: string) => void;
  onStopped: (finalText: string) => void;
}): ContinuousRecognitionHandle | null {
  if (typeof window === 'undefined') {
    params.onError('Speech recognition unavailable');
    return null;
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!RecognitionCtor) {
    params.onError('Voice input unsupported in this browser. Type your issue below.');
    return null;
  }

  let isActive = true;
  let accumulatedFinal = (params.initialText || '').trim();
  let instanceFinal = '';
  let instanceInterim = '';
  let activeRecognition: BrowserSpeechRecognition | null = null;
  let restartTimer: number | null = null;

  const mergeTexts = (a: string, b: string): string => {
    const cleanA = a.trim();
    const cleanB = b.trim();
    if (!cleanA) return cleanB;
    if (!cleanB) return cleanA;
    return `${cleanA} ${cleanB}`;
  };

  const emitUpdate = () => {
    const finalizedText = mergeTexts(accumulatedFinal, instanceFinal);
    const combinedText = mergeTexts(finalizedText, instanceInterim);
    params.onUpdate({
      finalizedText,
      interimText: instanceInterim.trim(),
      combinedText,
    });
  };

  const commitInstanceBuffers = (includeInterim: boolean) => {
    if (instanceFinal.trim()) {
      accumulatedFinal = mergeTexts(accumulatedFinal, instanceFinal);
      instanceFinal = '';
    }
    if (includeInterim && instanceInterim.trim()) {
      accumulatedFinal = mergeTexts(accumulatedFinal, instanceInterim);
      instanceInterim = '';
    }
  };

  const launchInstance = () => {
    if (!isActive) return;

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = params.bcp47 || 'hi-IN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        if (!isActive) return;
        const results = event.results;
        if (!results || results.length === 0) return;

        let nextFinal = '';
        let nextInterim = '';
        for (let i = 0; i < results.length; i += 1) {
          const item = results[i];
          const part = item?.[0]?.transcript?.trim() || '';
          if (!part) continue;
          if (item?.isFinal) {
            nextFinal = nextFinal ? `${nextFinal} ${part}` : part;
          } else {
            nextInterim = nextInterim ? `${nextInterim} ${part}` : part;
          }
        }

        instanceFinal = nextFinal;
        instanceInterim = nextInterim;
        emitUpdate();
      };

      recognition.onerror = (event) => {
        if (!isActive) return;
        // Ignore transient silence/abort notices so onend auto-restarts while recording is active
        if (event.error === 'no-speech' || event.error === 'aborted') {
          return;
        }
        isActive = false;
        commitInstanceBuffers(true);
        const message =
          event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? 'Microphone permission blocked. Please allow mic access or type below.'
            : event.error === 'audio-capture'
            ? 'No microphone detected. Please check your device mic or type below.'
            : `Mic error: ${event.error}`;
        params.onError(message);
        params.onStopped(accumulatedFinal);
      };

      recognition.onend = () => {
        // Commit any speech captured in this utterance segment (including trailing interim on pause)
        commitInstanceBuffers(true);
        emitUpdate();

        if (isActive) {
          if (restartTimer !== null) window.clearTimeout(restartTimer);
          restartTimer = window.setTimeout(() => {
            if (isActive) {
              launchInstance();
            }
          }, 120);
        } else {
          params.onStopped(accumulatedFinal);
        }
      };

      activeRecognition = recognition;
      recognition.start();
    } catch {
      if (isActive) {
        isActive = false;
        commitInstanceBuffers(true);
        params.onError('Could not start microphone recognition.');
        params.onStopped(accumulatedFinal);
      }
    }
  };

  launchInstance();

  return {
    stop: () => {
      if (!isActive) return;
      isActive = false;
      if (restartTimer !== null) {
        window.clearTimeout(restartTimer);
        restartTimer = null;
      }
      commitInstanceBuffers(true);
      const snapshot = accumulatedFinal;
      try {
        activeRecognition?.stop();
      } catch {
        params.onStopped(snapshot);
      }
    },
  };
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
