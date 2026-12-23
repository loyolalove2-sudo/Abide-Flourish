import { useState } from 'react';
import { BookmarkRibbon, RibbonColorId } from '../types/journal';
import { formatReadableDate } from '../utils/dates2027';
import { PWAInstallButton } from './PWAInstallButton';

const COVER_IMAGE_SRC = '/src/assets/images/journal_cover_linen_1798045090384.jpg';

const RIBBON_STYLES: Record<RibbonColorId, { bg: string; labelColor: string }> = {
  espresso: {
    bg: 'bg-[#4E3427]',
    labelColor: 'text-[#FBF8F4]',
  },
  gold: {
    bg: 'bg-[#A68145]',
    labelColor: 'text-[#FBF8F4]',
  },
  'rose-taupe': {
    bg: 'bg-[#8F6B63]',
    labelColor: 'text-[#FBF8F4]',
  },
};

interface CoverViewProps {
  ribbons: BookmarkRibbon[];
  lastDateKey: string;
  entryCount: number;
  onOpenJournal: (dateKey?: string) => void;
  onOpenReminders: () => void;
}

export function CoverView({
  ribbons,
  lastDateKey,
  entryCount,
  onOpenJournal,
  onOpenReminders,
}: CoverViewProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const lastDate = formatReadableDate(lastDateKey);

  return (
    <div className="desk-surface min-h-screen w-full flex flex-col items-center justify-center px-4 py-10 sm:px-8 sm:py-14">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16 animate-page-settle">
        {/* Hardcover Book Container */}
        <div className="relative flex flex-col items-center shrink-0">
          {/* Peeking satin bookmark ribbons from bottom edge of closed book */}
          <div
            className="absolute -bottom-11 right-10 sm:right-14 flex items-start gap-3 z-0"
            aria-label="Bookmark ribbons"
          >
            {ribbons.map((ribbon) => {
              const style = RIBBON_STYLES[ribbon.colorId];
              const targetDate = formatReadableDate(ribbon.dateKey);
              return (
                <button
                  key={ribbon.id}
                  type="button"
                  onClick={() => onOpenJournal(ribbon.dateKey)}
                  title={`Open "${ribbon.label}" (${targetDate.short})`}
                  aria-label={`Jump to bookmark ${ribbon.label}, ${targetDate.short}`}
                  className={`${style.bg} ${style.labelColor} ribbon-peek w-8 h-16 flex items-end justify-center pb-5 transition-transform duration-200 ease-out hover:translate-y-2 focus-visible:translate-y-2 cursor-pointer`}
                >
                  <span className="sr-only">{ribbon.label}</span>
                </button>
              );
            })}
          </div>

          {/* Warm Linen Hardcover */}
          <div
            role="region"
            aria-label="Abide & Flourish 2027 daily prayer journal cover"
            className="relative z-10 w-[min(90vw,410px)] aspect-[3/4] rounded-r-2xl rounded-l-md overflow-hidden journal-cover-shadow bg-[#E5D8C5] flex flex-col justify-between select-none"
          >
            {/* Background Linen Cover Photograph */}
            {!imageFailed ? (
              <img
                src={COVER_IMAGE_SRC}
                alt="Warm oatmeal linen hardcover embossed with a gold heart and fountain pen"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
              />
            ) : (
              /* Graceful CSS/SVG Fallback if image fails */
              <div className="absolute inset-0 bg-gradient-to-br from-[#EDE3D4] via-[#E5D8C5] to-[#D8C7B0] flex items-center justify-center pointer-events-none">
                <svg
                  viewBox="0 0 180 180"
                  className="w-40 h-40 text-[#A68145]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M90 144 C50 118, 28 92, 28 65 C28 45, 44 31, 63 31 C76 31, 86 39, 90 49 C94 39, 104 31, 117 31 C136 31, 152 45, 152 65 C152 92, 130 118, 90 144 Z" />
                  <path d="M40 36 L142 138" strokeWidth="3.2" />
                  <path d="M36 32 L54 38 L42 50 Z" fill="currentColor" />
                  <circle cx="52" cy="48" r="2.2" fill="currentColor" />
                </svg>
              </div>
            )}

            {/* Delicate bookbinding crease along the left spine */}
            <div
              className="absolute inset-y-0 left-0 w-7 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to right, rgba(58,36,26,0.22) 0%, rgba(58,36,26,0.08) 45%, rgba(255,250,242,0.22) 60%, rgba(255,250,242,0) 100%)',
              }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-y-0 left-7 w-px bg-[#3A241A]/15 pointer-events-none"
              aria-hidden="true"
            />

            {/* Soft top/bottom linen contrast veil for crisp serif typography */}
            <div
              className="absolute inset-x-0 top-0 h-40 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(244,236,225,0.62) 0%, rgba(244,236,225,0.24) 65%, rgba(244,236,225,0) 100%)',
              }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(244,236,225,0.68) 0%, rgba(244,236,225,0.24) 65%, rgba(244,236,225,0) 100%)',
              }}
              aria-hidden="true"
            />

            {/* Subtle inner debossed hairline frame */}
            <div
              className="absolute inset-5 left-9 rounded-sm border border-[#A68145]/30 pointer-events-none"
              aria-hidden="true"
            />

            {/* Top Title Area (positioned cleanly above the embossed heart & pen emblem) */}
            <div className="relative z-10 pt-11 sm:pt-12 pl-12 pr-8 text-center">
              <p className="font-display text-sm sm:text-base tracking-[0.26em] uppercase text-[#5C3F31] tabular-nums">
                2027
              </p>
              <h1 className="font-display text-[clamp(2rem,4vw,2.65rem)] font-medium leading-[1.08] tracking-tight text-[#3A241A] mt-1.5 [text-wrap:balance]">
                Abide &amp; Flourish
              </h1>
            </div>

            {/* Middle Spacer keeps the embossed gold heart & pen completely unobstructed */}
            <div className="flex-1" aria-hidden="true" />

            {/* Bottom Quiet Engraving */}
            <div className="relative z-10 pb-9 pl-12 pr-8 text-center">
              <div className="w-12 h-px bg-[#A68145]/60 mx-auto mb-3" aria-hidden="true" />
              <p className="font-body text-xs sm:text-[13px] italic text-[#5C3F31]">
                Daily Prayer Journal
              </p>
            </div>
          </div>
        </div>

        {/* Right Editorial Companion Column */}
        <div className="w-full max-w-md flex flex-col items-center lg:items-start text-center lg:text-left pt-6 lg:pt-0">
          <p className="font-body text-xs tracking-wide text-[#785B4C] tabular-nums">
            January 1 – December 31, 2027
            <span className="mx-2" aria-hidden="true">·</span>
            365 Pages
          </p>
          <h2 className="font-display text-[clamp(2.25rem,3.6vw,3.1rem)] font-normal leading-[1.1] text-[#3A241A] mt-3 [text-wrap:balance]">
            A quiet place for daily prayer, scripture, and sketches.
          </h2>
          <p className="font-body text-[15px] leading-[1.7] text-[#5C3F31] mt-4">
            Organized by date for every day of 2027 with unhurried prompts for gratitude, your own
            daily Scripture verse and reflection, answered petitions, hanging bookmark ribbons, and a
            tablet drawing page ready to export as a single-day PDF.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mt-8">
            <button
              type="button"
              onClick={() => onOpenJournal(lastDateKey)}
              className="min-h-[48px] px-7 py-3 bg-[#3A241A] text-[#FBF8F4] font-body text-sm font-medium rounded-md hover:bg-[#4E3427] active:scale-[0.99] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              {entryCount > 0 ? `Continue · ${lastDate.short}` : 'Open Journal'}
            </button>
            <button
              type="button"
              onClick={onOpenReminders}
              className="min-h-[48px] px-5 py-3 border border-[#C9B9A6] bg-[#FBF8F4]/70 text-[#3A241A] font-body text-sm rounded-md hover:bg-[#FBF8F4] hover:border-[#A68145] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              Daily Verse Reminder
            </button>
          </div>

          <div className="mt-3">
            <PWAInstallButton variant="cover" />
          </div>

          {/* Quick Ribbon Jump List */}
          <div className="w-full border-t border-[#D8CCC0] mt-9 pt-6">
            <p className="font-body text-xs text-[#785B4C] mb-3">
              Jump straight to a bookmark ribbon
            </p>
            <div className="flex flex-col divide-y divide-[#E6DDD1]">
              {ribbons.map((ribbon) => {
                const target = formatReadableDate(ribbon.dateKey);
                const swatch =
                  ribbon.colorId === 'espresso'
                    ? 'bg-[#4E3427]'
                    : ribbon.colorId === 'gold'
                      ? 'bg-[#A68145]'
                      : 'bg-[#8F6B63]';
                return (
                  <button
                    key={ribbon.id}
                    type="button"
                    onClick={() => onOpenJournal(ribbon.dateKey)}
                    className="min-h-[44px] w-full flex items-center justify-between gap-4 py-2 text-left hover:text-[#A68145] transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-2.5 h-5 shrink-0 ribbon-peek ${swatch}`}
                        aria-hidden="true"
                      />
                      <span className="font-body text-sm font-medium text-[#3A241A] group-hover:text-[#A68145] truncate">
                        {ribbon.label}
                      </span>
                    </span>
                    <span className="font-body text-xs text-[#785B4C] tabular-nums whitespace-nowrap shrink-0">
                      {target.short}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-body text-xs text-[#785B4C] mt-6 tabular-nums">
            Saved privately on this device
            {entryCount > 0 ? ` · ${entryCount} ${entryCount === 1 ? 'page' : 'pages'} begun` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
