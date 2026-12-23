import { useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Feather,
  FileText,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveDrawer,
  BookmarkRibbon,
  DailyEntrySummary,
  FavoriteVerse,
  ReminderSettings,
  RibbonColorId,
} from '../types/journal';
import {
  buildMonthGrid2027,
  formatReadableDate,
  formatTime12Hour,
  getMonthIndex,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  WEEKDAY_SHORT,
} from '../utils/dates2027';
import { PWAInstallButton } from './PWAInstallButton';

const RIBBON_SWATCH: Record<RibbonColorId, string> = {
  espresso: 'bg-[#4E3427]',
  gold: 'bg-[#A68145]',
  'rose-taupe': 'bg-[#8F6B63]',
};

interface DrawersProps {
  activeDrawer: ActiveDrawer;
  currentDateKey: string;
  summaries: Record<string, DailyEntrySummary>;
  ribbons: BookmarkRibbon[];
  reminders: ReminderSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  onClose: () => void;
  onSelectDate: (dateKey: string) => void;
  onUpdateRibbonLabel: (ribbonId: string, label: string) => void;
  onPinRibbonHere: (ribbonId: string) => void;
  onUpdateReminders: (patch: Partial<ReminderSettings>) => void;
  onRequestBrowserPermission: () => void;
  onPreviewNotification: () => void;
  onAddFavoriteVerse: (reference: string, text: string) => void;
  onRemoveFavoriteVerse: (id: string) => void;
}

export function Drawers({
  activeDrawer,
  currentDateKey,
  summaries,
  ribbons,
  reminders,
  notificationPermission,
  onClose,
  onSelectDate,
  onUpdateRibbonLabel,
  onPinRibbonHere,
  onUpdateReminders,
  onRequestBrowserPermission,
  onPreviewNotification,
  onAddFavoriteVerse,
  onRemoveFavoriteVerse,
}: DrawersProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(() => getMonthIndex(currentDateKey));
  const [newVerseRef, setNewVerseRef] = useState('');
  const [newVerseText, setNewVerseText] = useState('');

  useEffect(() => {
    if (activeDrawer === 'calendar') {
      setSelectedMonth(getMonthIndex(currentDateKey));
    }
  }, [activeDrawer, currentDateKey]);

  useEffect(() => {
    if (!activeDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawer, onClose]);

  if (!activeDrawer) return null;

  const title =
    activeDrawer === 'calendar'
      ? '2027 Calendar Index'
      : activeDrawer === 'bookmarks'
        ? 'Bookmark Ribbons'
        : 'Daily Verse Reminders';

  const subtitle =
    activeDrawer === 'calendar'
      ? 'Browse all 365 days of 2027'
      : activeDrawer === 'bookmarks'
        ? 'Label, pin, and jump to saved dates'
        : 'Set a gentle daily Scripture reminder';

  const monthCells = buildMonthGrid2027(selectedMonth);
  const ribbonsByDate = new Map<string, BookmarkRibbon[]>();
  for (const r of ribbons) {
    const arr = ribbonsByDate.get(r.dateKey) || [];
    arr.push(r);
    ribbonsByDate.set(r.dateKey, arr);
  }

  const handleAddVerse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVerseText.trim()) return;
    onAddFavoriteVerse(newVerseRef.trim(), newVerseText.trim());
    setNewVerseRef('');
    setNewVerseText('');
  };

  const writtenCount = Object.values(summaries).filter((s) => s.hasWriting).length;
  const doodleCount = Object.values(summaries).filter((s) => s.hasDoodle).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close panel"
        className="absolute inset-0 bg-[#3A241A]/30 backdrop-blur-[1px] cursor-pointer"
      />

      {/* Slide-Over Warm Linen Panel */}
      <aside className="relative z-10 w-full max-w-md h-full bg-[#FBF8F4] border-l border-[#D8CCC0] flex flex-col shadow-2xl animate-page-settle">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#D8CCC0]">
          <div>
            <h2 className="font-display text-[26px] font-medium leading-tight text-[#3A241A]">
              {title}
            </h2>
            <p className="font-body text-xs text-[#785B4C] mt-1">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5C3F31] hover:text-[#3A241A] hover:bg-[#EAE1D4] rounded-md transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {activeDrawer === 'calendar' && (
            <div>
              {/* Summary line */}
              <div className="text-xs text-[#785B4C] tabular-nums pb-4 border-b border-[#E6DDD1]">
                {writtenCount} {writtenCount === 1 ? 'day' : 'days'} written
                <span className="mx-2" aria-hidden="true">·</span>
                {doodleCount} {doodleCount === 1 ? 'sketch' : 'sketches'} saved
              </div>

              {/* 12 Month Quick Tabs */}
              <div className="grid grid-cols-4 gap-1.5 mt-4" role="tablist" aria-label="Months of 2027">
                {MONTH_SHORT_NAMES.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={selectedMonth === idx}
                    onClick={() => setSelectedMonth(idx)}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      selectedMonth === idx
                        ? 'bg-[#3A241A] text-[#FBF8F4]'
                        : 'bg-[#F3EDE4] text-[#5C3F31] hover:bg-[#EAE1D4]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Active Month Heading */}
              <div className="flex items-center justify-between mt-6 mb-3">
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => Math.max(0, m - 1))}
                  disabled={selectedMonth === 0}
                  aria-label="Previous month"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h3 className="font-display text-2xl font-medium text-[#3A241A] tabular-nums">
                  {MONTH_NAMES[selectedMonth]} 2027
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => Math.min(11, m + 1))}
                  disabled={selectedMonth === 11}
                  aria-label="Next month"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {WEEKDAY_SHORT.map((wd) => (
                  <span key={wd} className="text-[11px] text-[#8A6E5E] py-1">
                    {wd}
                  </span>
                ))}
              </div>

              {/* Month Grid */}
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell, index) => {
                  if (!cell.dateKey || !cell.day) {
                    return <div key={`empty-${index}`} className="min-h-[46px]" />;
                  }
                  const summary = summaries[cell.dateKey];
                  const cellRibbons = ribbonsByDate.get(cell.dateKey) || [];
                  const isCurrent = cell.dateKey === currentDateKey;

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => {
                        onSelectDate(cell.dateKey!);
                        onClose();
                      }}
                      className={`relative min-h-[48px] rounded-md border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer tabular-nums ${
                        isCurrent
                          ? 'bg-[#3A241A] text-[#FBF8F4] border-[#3A241A]'
                          : 'bg-[#FBF8F4] text-[#3A241A] border-[#E6DDD1] hover:bg-[#F3EDE4] hover:border-[#A68145]'
                      }`}
                      aria-label={`${MONTH_NAMES[selectedMonth]} ${cell.day}, 2027${summary?.hasWriting ? ', has entry' : ''}${summary?.hasDoodle ? ', has doodle' : ''}${cellRibbons.length ? ', bookmarked' : ''}`}
                    >
                      <span className="text-sm leading-none">{cell.day}</span>
                      <span className="flex items-center gap-1 h-2.5">
                        {summary?.hasWriting && (
                          <FileText
                            className={`w-2.5 h-2.5 ${isCurrent ? 'text-[#E7CFA2]' : 'text-[#785B4C]'}`}
                            aria-hidden="true"
                          />
                        )}
                        {summary?.hasDoodle && (
                          <Feather
                            className={`w-2.5 h-2.5 ${isCurrent ? 'text-[#E7CFA2]' : 'text-[#A68145]'}`}
                            aria-hidden="true"
                          />
                        )}
                        {cellRibbons.length > 0 && (
                          <Bookmark
                            className={`w-2.5 h-2.5 fill-current ${isCurrent ? 'text-[#FBF8F4]' : 'text-[#8F6B63]'}`}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Unboxed Legend */}
              <div className="mt-6 pt-4 border-t border-[#E6DDD1] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#785B4C]">
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#785B4C]" aria-hidden="true" />
                  Written entry
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Feather className="w-3.5 h-3.5 text-[#A68145]" aria-hidden="true" />
                  Doodle saved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 fill-current text-[#8F6B63]" aria-hidden="true" />
                  Ribbon pinned
                </span>
              </div>
            </div>
          )}

          {activeDrawer === 'bookmarks' && (
            <div className="space-y-6">
              <p className="font-body text-sm leading-relaxed text-[#5C3F31]">
                Move your three satin bookmark ribbons to hold your place on meaningful dates—such
                as today&rsquo;s reading, an answered prayer, or a page you want to return to.
              </p>

              <div className="divide-y divide-[#E6DDD1] border-y border-[#E6DDD1]">
                {ribbons.map((ribbon) => {
                  const readable = formatReadableDate(ribbon.dateKey);
                  const summary = summaries[ribbon.dateKey];
                  const isHere = ribbon.dateKey === currentDateKey;

                  return (
                    <div key={ribbon.id} className="py-5">
                      <div className="flex items-start gap-4">
                        <span
                          className={`w-4 h-12 shrink-0 ribbon-tail ${RIBBON_SWATCH[ribbon.colorId]}`}
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <label htmlFor={`ribbon-label-${ribbon.id}`} className="sr-only">
                            Bookmark ribbon label
                          </label>
                          <input
                            id={`ribbon-label-${ribbon.id}`}
                            type="text"
                            value={ribbon.label}
                            maxLength={20}
                            onChange={(e) => onUpdateRibbonLabel(ribbon.id, e.target.value)}
                            className="writing-line-input w-full font-display text-xl font-medium text-[#3A241A] pb-1"
                          />
                          <p className="font-body text-xs text-[#785B4C] mt-1.5 tabular-nums">
                            {readable.full}
                          </p>
                          {summary?.previewText && (
                            <p className="font-body text-xs italic text-[#8A6E5E] mt-1 truncate">
                              {summary.previewText}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 mt-3.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectDate(ribbon.dateKey);
                                onClose();
                              }}
                              className="min-h-[40px] px-4 text-xs font-medium bg-[#3A241A] text-[#FBF8F4] hover:bg-[#4E3427] rounded-md transition-colors cursor-pointer"
                            >
                              Jump to Page
                            </button>
                            <button
                              type="button"
                              onClick={() => onPinRibbonHere(ribbon.id)}
                              disabled={isHere}
                              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs border border-[#D8CCC0] text-[#3A241A] hover:bg-[#EAE1D4] disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer"
                            >
                              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isHere ? 'Pinned here' : 'Pin to current day'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeDrawer === 'reminders' && (
            <div className="space-y-6">
              {/* Toggle & Time */}
              <div className="bg-[#F3EDE4]/70 border border-[#E2D8CB] rounded-lg p-5 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-xl font-medium text-[#3A241A]">
                      Daily Verse Alert
                    </p>
                    <p className="font-body text-xs text-[#785B4C] mt-0.5 tabular-nums">
                      {reminders.enabled
                        ? `Scheduled for ${formatTime12Hour(reminders.time)}`
                        : 'Currently paused'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reminders.enabled}
                    aria-label="Enable daily verse reminder"
                    onClick={() => onUpdateReminders({ enabled: !reminders.enabled })}
                    className={`relative min-h-[34px] w-14 rounded-full transition-colors cursor-pointer shrink-0 ${
                      reminders.enabled ? 'bg-[#3A241A]' : 'bg-[#CFC2B2]'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-[#FBF8F4] shadow transition-transform ${
                        reminders.enabled ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-4 border-t border-[#DFD4C6]">
                  <label
                    htmlFor="reminder-time"
                    className="block font-body text-xs text-[#5C3F31] mb-2"
                  >
                    Reminder time
                  </label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={reminders.time}
                    onChange={(e) => onUpdateReminders({ time: e.target.value })}
                    className="min-h-[44px] w-full px-3.5 rounded-md border border-[#C9B9A6] bg-[#FBF8F4] text-[#3A241A] text-sm tabular-nums focus:border-[#A68145] focus:outline-none"
                  />
                </div>

                <div className="pt-4 border-t border-[#DFD4C6] space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs text-[#5C3F31]">
                    <span>Browser alerts</span>
                    <span className="font-medium text-[#3A241A]">
                      {notificationPermission === 'granted'
                        ? 'Allowed'
                        : notificationPermission === 'denied'
                          ? 'Blocked in browser'
                          : notificationPermission === 'unsupported'
                            ? 'In-app banner only'
                            : 'Not requested yet'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {notificationPermission === 'default' && (
                      <button
                        type="button"
                        onClick={onRequestBrowserPermission}
                        className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs font-medium bg-[#3A241A] text-[#FBF8F4] hover:bg-[#4E3427] rounded-md transition-colors cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Enable Browser Alerts</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onPreviewNotification}
                      className="min-h-[44px] px-4 text-xs font-medium border border-[#C9B9A6] bg-[#FBF8F4] text-[#3A241A] hover:bg-[#EAE1D4] rounded-md transition-colors cursor-pointer"
                    >
                      Preview Reminder
                    </button>
                  </div>

                  <p className="text-[11px] leading-relaxed text-[#785B4C]">
                    Reminders surface the Scripture verse you typed for the active day. If that day
                    is still blank, a verse from your saved favorites below is shown instead.
                  </p>
                </div>
              </div>

              {/* User-Managed Favorite Verses Fallback */}
              <div>
                <h3 className="font-display text-2xl font-medium text-[#3A241A] border-b border-[#E6DDD1] pb-2">
                  Saved Favorite Verses
                </h3>
                <p className="font-body text-xs text-[#785B4C] mt-2">
                  Optional verses of your own choice for daily reminders when a new page is empty.
                </p>

                <form onSubmit={handleAddVerse} className="mt-4 space-y-2.5">
                  <input
                    type="text"
                    value={newVerseRef}
                    onChange={(e) => setNewVerseRef(e.target.value)}
                    placeholder="Reference (e.g. Lamentations 3:22–23)"
                    aria-label="Favorite verse reference"
                    className="writing-line-input w-full min-h-[42px] py-1.5 text-sm text-[#3A241A] placeholder:text-[#A38B7C]"
                  />
                  <textarea
                    value={newVerseText}
                    onChange={(e) => setNewVerseText(e.target.value)}
                    placeholder="Type a personal favorite verse to keep for reminders..."
                    aria-label="Favorite verse text"
                    rows={2}
                    className="w-full px-3 py-2 border border-[#D8CCC0] rounded-md bg-[#FBF8F4] text-sm text-[#3A241A] placeholder:text-[#A38B7C] focus:border-[#A68145] focus:outline-none resize-y"
                  />
                  <button
                    type="submit"
                    disabled={!newVerseText.trim()}
                    className="min-h-[42px] px-4 inline-flex items-center gap-1.5 text-xs font-medium bg-[#EAE1D4] text-[#3A241A] hover:bg-[#DFD3C2] disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Favorite Verse</span>
                  </button>
                </form>

                {reminders.favoriteVerses.length === 0 ? (
                  <p className="mt-5 font-body text-sm italic text-[#8A6E5E]">
                    No saved favorite verses yet. You can also save directly from any journal page.
                  </p>
                ) : (
                  <ul className="mt-5 divide-y divide-[#E6DDD1] border-t border-[#E6DDD1]">
                    {reminders.favoriteVerses.map((v: FavoriteVerse) => (
                      <li key={v.id} className="py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-lg italic leading-snug text-[#3A241A]">
                            &ldquo;{v.text}&rdquo;
                          </p>
                          {v.reference && (
                            <p className="font-body text-xs text-[#785B4C] mt-1">
                              — {v.reference}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveFavoriteVerse(v.id)}
                          aria-label={`Remove saved verse ${v.reference || v.text}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#9A8070] hover:text-[#3A241A] hover:bg-[#EAE1D4]/70 rounded-md cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Install App on Android Tablet / Phone */}
              <div className="pt-5 border-t border-[#E6DDD1]">
                <h3 className="font-display text-xl font-medium text-[#3A241A]">
                  Use as an Installed App
                </h3>
                <p className="font-body text-xs text-[#785B4C] mt-1 leading-relaxed">
                  Download Abide &amp; Flourish to your Android tablet or phone home screen for full-screen offline journaling.
                </p>
                <div className="mt-3">
                  <PWAInstallButton variant="subtle" />
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
