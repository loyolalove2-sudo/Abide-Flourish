import { Bell, X } from 'lucide-react';
import { NotificationBannerState } from '../types/journal';
import { formatReadableDate } from '../utils/dates2027';

interface VerseNotificationBannerProps {
  banner: NotificationBannerState;
  onOpenDate: (dateKey: string) => void;
  onDismiss: () => void;
}

export function VerseNotificationBanner({
  banner,
  onOpenDate,
  onDismiss,
}: VerseNotificationBannerProps) {
  if (!banner.visible) return null;

  const dateInfo = formatReadableDate(banner.dateKey);

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 animate-page-settle"
    >
      <div className="bg-[#FBF8F4] border border-[#C9B9A6] rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="mt-0.5 text-[#A68145] shrink-0" aria-hidden="true">
            <Bell className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-body text-xs text-[#785B4C] tabular-nums">
              Daily Verse Reminder
              <span className="mx-2" aria-hidden="true">·</span>
              {dateInfo.short}
              {banner.source === 'favorite' ? ' · From your saved verses' : ''}
            </p>
            {banner.source === 'empty' ? (
              <p className="font-display text-lg italic text-[#3A241A] mt-1">
                Pause for a quiet moment today and enter your chosen Scripture verse for reflection.
              </p>
            ) : (
              <>
                <p className="font-display text-lg sm:text-xl italic leading-snug text-[#3A241A] mt-1">
                  &ldquo;{banner.text}&rdquo;
                </p>
                {banner.reference && (
                  <p className="font-body text-xs text-[#5C3F31] mt-1">— {banner.reference}</p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => onOpenDate(banner.dateKey)}
            className="min-h-[44px] px-4 py-2 text-xs font-medium text-[#3A241A] bg-[#EAE1D4] hover:bg-[#DFD3C2] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Open Page
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss daily verse reminder"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#785B4C] hover:text-[#3A241A] hover:bg-[#EAE1D4]/70 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
