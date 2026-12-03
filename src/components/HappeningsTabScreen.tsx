import React from 'react';
import { CalendarDays, CheckCircle2, MapPin, Megaphone, Volume2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const HappeningsTabScreen: React.FC = () => {
  const { happenings, toggleHappeningAck, currentLang, speak } = useCampus();

  return (
    <div className="flex flex-col gap-3 pb-28">
      <section aria-label="Upcoming LPU campus happenings" className="flex flex-col gap-3">
        {happenings.length === 0 ? (
          <div className="bg-white border border-dashed border-light-outline-variant rounded-2xl p-6 text-center flex flex-col items-center gap-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-apricot-mist text-light-primary flex items-center justify-center">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-title text-sm font-bold text-light-on-surface">
                No Campus Notices Posted Yet
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant mt-1 leading-relaxed">
                No upcoming campus announcements or events have been posted yet.
              </p>
            </div>
          </div>
        ) : (
          happenings.map((event) => (
            <article
              key={event.id}
              className="bg-white border border-light-outline-variant rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs font-bold text-light-primary uppercase">
                  {event.category}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      `${event.title}। ${event.prepNote}`,
                      `${event.title}. ${event.prepNote}`,
                      currentLang.bcp47
                    )
                  }
                  aria-label={`Hear details for ${event.title}`}
                  className="w-8 h-8 rounded-full bg-apricot-mist text-light-primary flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <h2 className="font-title text-base font-bold text-light-on-surface leading-snug">
                {event.title}
              </h2>

              <div className="flex flex-col gap-1 text-xs text-light-on-surface-variant">
                <p className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <CalendarDays className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
                  <span>{event.dateTimeIST}</span>
                </p>
                <p className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-lpu-orange shrink-0" />
                  <span>{event.location}</span>
                </p>
              </div>

              <p className="font-body text-xs text-light-on-surface bg-light-surface-container-low rounded-xl p-2.5 border border-light-outline-variant">
                {event.prepNote}
              </p>

              <button
                type="button"
                onClick={() => toggleHappeningAck(event.id)}
                className={`min-h-[42px] w-full rounded-xl font-label text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  event.acknowledged
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-primary text-white active:bg-terracotta'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{event.acknowledged ? 'Prep Acknowledged ✓' : 'Acknowledge Event Prep'}</span>
              </button>
            </article>
          ))
        )}
      </section>
    </div>
  );
};
