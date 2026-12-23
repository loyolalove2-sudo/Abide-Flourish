import { Pin } from 'lucide-react';
import { BookmarkRibbon, RibbonColorId } from '../types/journal';
import { formatReadableDate } from '../utils/dates2027';

const RIBBON_PALETTE: Record<
  RibbonColorId,
  { fabric: string; hover: string; text: string; trim: string }
> = {
  espresso: {
    fabric: 'bg-[#4E3427]',
    hover: 'hover:bg-[#3A241A]',
    text: 'text-[#FBF8F4]',
    trim: 'border-[#73513F]/50',
  },
  gold: {
    fabric: 'bg-[#A68145]',
    hover: 'hover:bg-[#937039]',
    text: 'text-[#FBF8F4]',
    trim: 'border-[#D1B581]/55',
  },
  'rose-taupe': {
    fabric: 'bg-[#8F6B63]',
    hover: 'hover:bg-[#7A5952]',
    text: 'text-[#FBF8F4]',
    trim: 'border-[#B6948C]/50',
  },
};

interface BookmarkRibbonsProps {
  ribbons: BookmarkRibbon[];
  currentDateKey: string;
  onJumpToDate: (dateKey: string) => void;
  onPinRibbonHere: (ribbonId: string) => void;
}

export function BookmarkRibbons({
  ribbons,
  currentDateKey,
  onJumpToDate,
  onPinRibbonHere,
}: BookmarkRibbonsProps) {
  return (
    <div
      className="flex items-start justify-end gap-2 sm:gap-3 pr-3 sm:pr-6"
      aria-label="Hanging bookmark ribbons"
    >
      {ribbons.map((ribbon) => {
        const palette = RIBBON_PALETTE[ribbon.colorId];
        const isHere = ribbon.dateKey === currentDateKey;
        const readable = formatReadableDate(ribbon.dateKey);

        return (
          <div key={ribbon.id} className="group flex flex-col items-center">
            <button
              type="button"
              onClick={() => onJumpToDate(ribbon.dateKey)}
              title={`${ribbon.label} — ${readable.full}${isHere ? ' (pinned here)' : ''}`}
              aria-label={`Jump to ${ribbon.label} bookmark on ${readable.short}`}
              className={`relative ribbon-tail ${palette.fabric} ${palette.hover} ${palette.text} min-w-[44px] sm:min-w-[68px] max-w-[96px] px-2 pt-2.5 pb-5 flex flex-col items-center justify-start transition-transform duration-200 ease-out cursor-pointer ${
                isHere ? 'translate-y-0.5' : '-translate-y-1 hover:translate-y-1'
              }`}
            >
              {/* Subtle vertical satin edge stitching */}
              <span
                className={`absolute inset-y-0 left-1 right-1 border-x ${palette.trim} pointer-events-none`}
                aria-hidden="true"
              />
              <span className="relative text-[11px] font-medium leading-tight truncate max-w-[68px]">
                {ribbon.label}
              </span>
              <span className="relative text-[10px] opacity-85 tabular-nums mt-0.5 whitespace-nowrap">
                {readable.short.replace(', 2027', '')}
              </span>
            </button>

            {!isHere ? (
              <button
                type="button"
                onClick={() => onPinRibbonHere(ribbon.id)}
                title={`Move "${ribbon.label}" ribbon to this page`}
                aria-label={`Pin ${ribbon.label} ribbon to current date`}
                className="mt-1 min-h-[28px] min-w-[28px] px-1.5 flex items-center justify-center text-[10px] text-[#785B4C] hover:text-[#3A241A] opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
              >
                <Pin className="w-3 h-3 mr-0.5" aria-hidden="true" />
                <span>Pin</span>
              </button>
            ) : (
              <span className="mt-1 text-[10px] italic text-[#A68145] leading-[28px]">
                Pinned
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
