import React, { useRef, useState } from 'react';
import { MessageSquareHeart, Mic, Send, Star, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { RecognitionHandle, isSpeechRecognitionSupported, startSpeechRecognition } from '../utils/speech';

export const FeedbackScreen: React.FC = () => {
  const { feedbackEntries, submitWorkerFeedback, currentLang, speak } = useCampus();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<RecognitionHandle | null>(null);

  const avgRating =
    feedbackEntries.length > 0
      ? (
          feedbackEntries.reduce((sum, item) => sum + item.rating, 0) / feedbackEntries.length
        ).toFixed(1)
      : '—';

  const handleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) return;

    setIsListening(true);
    recognitionRef.current = startSpeechRecognition(
      currentLang.bcp47,
      (transcript) => {
        setComment(transcript);
        setIsListening(false);
      },
      () => setIsListening(false),
      () => setIsListening(false)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) return;
    submitWorkerFeedback(rating, trimmed);
    setComment('');
  };

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Live Feedback Summary */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
        <div>
          <p className="font-label text-xs font-bold text-light-primary uppercase">
            Shift Feedback Log
          </p>
          <p className="font-display text-3xl font-extrabold text-light-on-surface tabular-nums mt-0.5">
            {feedbackEntries.length > 0 ? `${avgRating} / 5.0` : 'Day 1'}
          </p>
          <p className="font-body text-xs text-light-on-surface-variant">
            {feedbackEntries.length === 0
              ? 'No feedback entries submitted yet'
              : `${feedbackEntries.length} recorded ${
                  feedbackEntries.length === 1 ? 'entry' : 'entries'
                }`}
          </p>
        </div>
        <div className="flex items-center gap-0.5 text-lpu-orange">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`w-5 h-5 ${
                feedbackEntries.length > 0 && n <= Math.round(Number(avgRating))
                  ? 'fill-current'
                  : 'text-slate-300'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Submit Voice / Text Feedback */}
      <section className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <h2 className="font-title text-sm font-bold text-light-on-surface">
          Submit Shift Feedback
        </h2>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`Rate ${star} stars`}
              className="w-10 h-10 rounded-xl bg-light-surface-container flex items-center justify-center cursor-pointer"
            >
              <Star
                className={`w-5 h-5 ${
                  star <= rating ? 'text-lpu-orange fill-current' : 'text-slate-300'
                }`}
              />
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share shift feedback or equipment request..."
            className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-3 text-sm font-body text-light-on-surface"
          />

          <div className="flex gap-2">
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={handleVoiceInput}
                className={`min-h-[46px] px-3.5 rounded-xl font-label text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isListening
                    ? 'bg-light-error text-white animate-pulse'
                    : 'bg-apricot-mist text-light-on-surface border border-light-outline-variant'
                }`}
              >
                <Mic className="w-4 h-4" />
                <span>{isListening ? 'Listening...' : 'Voice'}</span>
              </button>
            )}
            <button
              type="submit"
              className="min-h-[46px] flex-1 px-4 rounded-xl bg-light-primary text-white font-label text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Submit Feedback</span>
            </button>
          </div>
        </form>
      </section>

      {/* Recorded Feedback Entries */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-title text-sm font-bold text-light-on-surface px-1">
          Recorded Remarks ({feedbackEntries.length})
        </h2>

        {feedbackEntries.length === 0 ? (
          <div className="bg-white border border-dashed border-light-outline-variant rounded-2xl p-5 text-center flex flex-col items-center gap-2">
            <MessageSquareHeart className="w-6 h-6 text-lpu-orange" />
            <p className="font-body text-xs text-light-on-surface-variant">
              No feedback or supervisor remarks logged yet.
            </p>
          </div>
        ) : (
          feedbackEntries.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-1.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-title text-sm font-bold text-light-on-surface">{item.from}</p>
                  <p className="font-label text-[11px] text-light-on-surface-variant">
                    {item.role} · {item.timestampIST}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speak(item.comment, item.comment, currentLang.bcp47)}
                  aria-label="Hear remark aloud"
                  className="w-9 h-9 rounded-full bg-apricot-mist text-light-primary flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <p className="font-body text-xs text-light-on-surface leading-relaxed">
                {item.comment}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
};
