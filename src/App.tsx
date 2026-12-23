import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Feather, PenLine } from 'lucide-react';
import {
  ActiveDrawer,
  BookmarkRibbon,
  DailyEntry,
  DailyEntrySummary,
  DoodlePaperStyle,
  NotificationBannerState,
  ReminderSettings,
} from './types/journal';
import {
  addDaysClamped,
  formatReadableDate,
  getDayOfYear,
  getLocalTodayStamp,
  isValid2027DateKey,
  MAX_DATE_KEY,
  MIN_DATE_KEY,
  pad2,
} from './utils/dates2027';
import {
  createEmptyEntry,
  loadAllSummaries,
  loadEntry,
  loadLastDate,
  loadReminders,
  loadRibbons,
  saveEntry,
  saveLastDate,
  saveReminders,
  saveRibbons,
  summarizeEntry,
} from './utils/storage';
import { exportDayToPdf } from './utils/pdfExport';
import { CoverView } from './components/CoverView';
import { BookmarkRibbons } from './components/BookmarkRibbons';
import { WritingPage } from './components/WritingPage';
import { DoodlePage, DoodlePageHandle } from './components/DoodlePage';
import { Drawers } from './components/Drawers';
import { VerseNotificationBanner } from './components/VerseNotificationBanner';
import { OfflineIndicator } from './components/OfflineIndicator';

function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export default function App() {
  const [view, setView] = useState<'cover' | 'journal'>('cover');
  const [currentDateKey, setCurrentDateKey] = useState<string>(() => loadLastDate());
  const [entry, setEntry] = useState<DailyEntry>(() => createEmptyEntry(loadLastDate()));
  const [summaries, setSummaries] = useState<Record<string, DailyEntrySummary>>({});
  const [ribbons, setRibbons] = useState<BookmarkRibbon[]>(() => loadRibbons());
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminders());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());

  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [mobilePageTab, setMobilePageTab] = useState<'write' | 'doodle'>('write');
  const [doodleExpanded, setDoodleExpanded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [banner, setBanner] = useState<NotificationBannerState>({
    visible: false,
    dateKey: MIN_DATE_KEY,
    reference: '',
    text: '',
    source: 'empty',
  });

  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const doodleRef = useRef<DoodlePageHandle | null>(null);
  const pendingEntryRef = useRef<DailyEntry | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Load initial summaries once on boot
  useEffect(() => {
    let active = true;
    loadAllSummaries().then((loaded) => {
      if (active) setSummaries(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load entry whenever active date changes
  useEffect(() => {
    let active = true;
    saveLastDate(currentDateKey);
    loadEntry(currentDateKey).then((loaded) => {
      if (active) {
        setEntry(loaded);
        pendingEntryRef.current = null;
        setSaveStatus('saved');
      }
    });
    return () => {
      active = false;
    };
  }, [currentDateKey]);

  // Flush any pending save before unmounting
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (pendingEntryRef.current) {
        void saveEntry(pendingEntryRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistEntryNow = useCallback(async (target: DailyEntry) => {
    pendingEntryRef.current = null;
    await saveEntry(target);
    const summary = summarizeEntry(target);
    setSummaries((prev) => {
      const next = { ...prev };
      if (summary.hasWriting || summary.hasDoodle) {
        next[target.dateKey] = summary;
      } else {
        delete next[target.dateKey];
      }
      return next;
    });
    setSaveStatus('saved');
  }, []);

  const handleEntryChange = useCallback(
    (patch: Partial<DailyEntry>) => {
      setEntry((prev) => {
        const next: DailyEntry = { ...prev, ...patch };
        pendingEntryRef.current = next;
        setSaveStatus('saving');
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          void persistEntryNow(next);
        }, 380);
        return next;
      });
    },
    [persistEntryNow],
  );

  const flushAndSwitchDate = useCallback(
    async (dateKey: string) => {
      if (!isValid2027DateKey(dateKey)) return;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (pendingEntryRef.current) {
        await persistEntryNow(pendingEntryRef.current);
      }
      setCurrentDateKey(dateKey);
      setView('journal');
    },
    [persistEntryNow],
  );

  const handleOpenJournal = useCallback(
    (dateKey?: string) => {
      if (dateKey && isValid2027DateKey(dateKey)) {
        void flushAndSwitchDate(dateKey);
      } else {
        setView('journal');
      }
    },
    [flushAndSwitchDate],
  );

  const handlePinRibbonHere = useCallback(
    (ribbonId: string) => {
      setRibbons((prev) => {
        const next = prev.map((r) =>
          r.id === ribbonId ? { ...r, dateKey: currentDateKey } : r,
        );
        saveRibbons(next);
        const target = next.find((r) => r.id === ribbonId);
        if (target) {
          showToast(`Pinned "${target.label}" to ${formatReadableDate(currentDateKey).short}`);
        }
        return next;
      });
    },
    [currentDateKey, showToast],
  );

  const handleUpdateRibbonLabel = useCallback((ribbonId: string, label: string) => {
    setRibbons((prev) => {
      const next = prev.map((r) => (r.id === ribbonId ? { ...r, label } : r));
      saveRibbons(next);
      return next;
    });
  }, []);

  const handleUpdateReminders = useCallback((patch: Partial<ReminderSettings>) => {
    setReminders((prev) => {
      const next = { ...prev, ...patch };
      saveReminders(next);
      return next;
    });
  }, []);

  const handleAddFavoriteVerse = useCallback(
    (reference: string, text: string) => {
      const trimmedText = text.trim();
      if (!trimmedText) return;
      setReminders((prev) => {
        const exists = prev.favoriteVerses.some(
          (v) => v.text.toLowerCase() === trimmedText.toLowerCase(),
        );
        if (exists) {
          showToast('That verse is already saved for reminders');
          return prev;
        }
        const next: ReminderSettings = {
          ...prev,
          favoriteVerses: [
            {
              id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              reference: reference.trim(),
              text: trimmedText,
            },
            ...prev.favoriteVerses,
          ],
        };
        saveReminders(next);
        showToast('Verse saved for daily reminders');
        return next;
      });
    },
    [showToast],
  );

  const handleRemoveFavoriteVerse = useCallback((id: string) => {
    setReminders((prev) => {
      const next = {
        ...prev,
        favoriteVerses: prev.favoriteVerses.filter((v) => v.id !== id),
      };
      saveReminders(next);
      return next;
    });
  }, []);

  const triggerDailyVerseReminder = useCallback(
    async (sendBrowserAlert: boolean) => {
      const verseText = entry.scriptureVerse.trim();
      const verseRef = entry.scriptureReference.trim();

      let chosenText = verseText;
      let chosenRef = verseRef;
      let source: NotificationBannerState['source'] = 'entry';

      if (!chosenText) {
        if (reminders.favoriteVerses.length > 0) {
          const dayIdx = (getDayOfYear(currentDateKey) - 1) % reminders.favoriteVerses.length;
          const fallback = reminders.favoriteVerses[dayIdx];
          chosenText = fallback.text;
          chosenRef = fallback.reference;
          source = 'favorite';
        } else {
          source = 'empty';
        }
      }

      setBanner({
        visible: true,
        dateKey: currentDateKey,
        reference: chosenRef,
        text: chosenText,
        source,
      });

      if (sendBrowserAlert && notificationPermission === 'granted' && 'Notification' in window) {
        try {
          const body =
            source === 'empty'
              ? 'Take a quiet moment to enter your daily Scripture verse.'
              : chosenRef
                ? `"${chosenText}" — ${chosenRef}`
                : `"${chosenText}"`;
          new Notification('Abide & Flourish', { body });
        } catch {
          // ignore if browser blocks Notification construction in iframe
        }
      }
    },
    [currentDateKey, entry.scriptureReference, entry.scriptureVerse, notificationPermission, reminders.favoriteVerses],
  );

  const handleRequestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      showToast('In-app reminders are active in this browser');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotificationPermission(res);
      showToast(
        res === 'granted'
          ? 'Browser verse notifications enabled'
          : 'In-app verse banner will be used instead',
      );
    } catch {
      setNotificationPermission('unsupported');
    }
  }, [showToast]);

  // Scheduled check every 20s while the journal tab is open
  useEffect(() => {
    if (!reminders.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const todayStamp = getLocalTodayStamp();
      if (reminders.lastNotifiedDate === todayStamp) return;

      const currentHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      if (currentHHMM === reminders.time) {
        void triggerDailyVerseReminder(true);
        handleUpdateReminders({ lastNotifiedDate: todayStamp });
      }
    };

    checkSchedule();
    const intervalId = window.setInterval(checkSchedule, 20000);
    return () => window.clearInterval(intervalId);
  }, [reminders.enabled, reminders.lastNotifiedDate, reminders.time, triggerDailyVerseReminder, handleUpdateReminders]);

  const handleExportPdf = useCallback(async () => {
    setIsExporting(true);
    try {
      const liveDoodle = doodleRef.current?.getDataUrl();
      const fileName = await exportDayToPdf(entry, liveDoodle);
      showToast(`Exported ${fileName}`);
    } catch {
      showToast('Could not export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, [entry, showToast]);

  const handlePaperStyleChange = useCallback(
    (paperStyle: DoodlePaperStyle) => {
      handleEntryChange({ paperStyle });
    },
    [handleEntryChange],
  );

  const handleDoodleChange = useCallback(
    (doodleDataUrl: string | null) => {
      handleEntryChange({ doodleDataUrl });
    },
    [handleEntryChange],
  );

  const entryCount = useMemo(
    () => Object.values(summaries).filter((s) => s.hasWriting || s.hasDoodle).length,
    [summaries],
  );

  const dateInfo = formatReadableDate(currentDateKey);
  const canGoPrev = currentDateKey > MIN_DATE_KEY;
  const canGoNext = currentDateKey < MAX_DATE_KEY;

  return (
    <div className="min-h-screen w-full text-[#3A241A]">
      {view === 'cover' ? (
        <CoverView
          ribbons={ribbons}
          lastDateKey={currentDateKey}
          entryCount={entryCount}
          onOpenJournal={handleOpenJournal}
          onOpenReminders={() => {
            setView('journal');
            setActiveDrawer('reminders');
          }}
        />
      ) : (
        <div className="desk-surface min-h-screen flex flex-col">
          {/* Clean 3-Zone Top Navigation Bar */}
          <header className="sticky top-0 z-30 bg-[#F3EDE4]/95 backdrop-blur-sm border-b border-[#D8CCC0] px-4 sm:px-6 lg:px-8">
            <div className="max-w-[1320px] mx-auto h-16 flex items-center justify-between gap-4 sm:gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <button
                type="button"
                onClick={() => setView('cover')}
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#3A241A] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#5C3F31] transition-colors"
              >
                Abide &amp; Flourish
              </button>

              {/* Zone 2: 4 concise single-line text links */}
              <nav
                className="hidden md:flex items-center gap-6 text-sm text-[#5C3F31]"
                aria-label="Journal sections"
              >
                <button
                  type="button"
                  onClick={() => setView('cover')}
                  className="hover:text-[#3A241A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cover
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('calendar')}
                  className="hover:text-[#3A241A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Calendar
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('bookmarks')}
                  className="hover:text-[#3A241A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Bookmarks
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('reminders')}
                  className="hover:text-[#3A241A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reminders
                </button>
              </nav>

              {/* Zone 3: 1 primary action */}
              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExporting}
                  className="min-h-[42px] px-4 py-2 inline-flex items-center gap-2 text-xs font-medium text-[#FBF8F4] bg-[#3A241A] hover:bg-[#4E3427] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isExporting ? 'Exporting...' : 'Export PDF'}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Compact Mobile Navigation Row (shown below md so all 4 links remain accessible) */}
          <nav
            className="md:hidden flex items-center justify-around border-b border-[#D8CCC0] bg-[#F3EDE4]/90 px-2 py-1 text-xs text-[#5C3F31]"
            aria-label="Mobile journal navigation"
          >
            <button
              type="button"
              onClick={() => setView('cover')}
              className="min-h-[40px] px-3 hover:text-[#3A241A] whitespace-nowrap cursor-pointer"
            >
              Cover
            </button>
            <button
              type="button"
              onClick={() => setActiveDrawer('calendar')}
              className="min-h-[40px] px-3 hover:text-[#3A241A] whitespace-nowrap cursor-pointer"
            >
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setActiveDrawer('bookmarks')}
              className="min-h-[40px] px-3 hover:text-[#3A241A] whitespace-nowrap cursor-pointer"
            >
              Bookmarks
            </button>
            <button
              type="button"
              onClick={() => setActiveDrawer('reminders')}
              className="min-h-[40px] px-3 hover:text-[#3A241A] whitespace-nowrap cursor-pointer"
            >
              Reminders
            </button>
          </nav>

          {/* Daily Verse Notification Banner */}
          <VerseNotificationBanner
            banner={banner}
            onOpenDate={(dk) => {
              void flushAndSwitchDate(dk);
              setBanner((prev) => ({ ...prev, visible: false }));
            }}
            onDismiss={() => setBanner((prev) => ({ ...prev, visible: false }))}
          />

          {/* Main Open Journal Area */}
          <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-14">
            {/* Date Stepper & Hanging Bookmark Ribbons */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-end justify-between gap-4 mb-0">
              {/* Date Stepper */}
              <div className="flex items-center gap-2 pb-3">
                <button
                  type="button"
                  onClick={() => void flushAndSwitchDate(addDaysClamped(currentDateKey, -1))}
                  disabled={!canGoPrev}
                  aria-label="Previous day"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-[#CFC2B2] bg-[#FBF8F4]/90 text-[#3A241A] hover:bg-[#FBF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <label htmlFor="date-jump-input" className="sr-only">
                  Choose date in 2027
                </label>
                <input
                  id="date-jump-input"
                  type="date"
                  min={MIN_DATE_KEY}
                  max={MAX_DATE_KEY}
                  value={currentDateKey}
                  onChange={(e) => {
                    if (isValid2027DateKey(e.target.value)) {
                      void flushAndSwitchDate(e.target.value);
                    }
                  }}
                  className="min-h-[44px] px-3 rounded-md border border-[#CFC2B2] bg-[#FBF8F4]/90 text-sm text-[#3A241A] tabular-nums focus:border-[#A68145] focus:outline-none cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => void flushAndSwitchDate(addDaysClamped(currentDateKey, 1))}
                  disabled={!canGoNext}
                  aria-label="Next day"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-[#CFC2B2] bg-[#FBF8F4]/90 text-[#3A241A] hover:bg-[#FBF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <span className="hidden xl:inline text-xs text-[#785B4C] pl-2">
                  {dateInfo.weekday}
                </span>
              </div>

              {/* Hanging Satin Bookmark Ribbons */}
              <BookmarkRibbons
                ribbons={ribbons}
                currentDateKey={currentDateKey}
                onJumpToDate={(dk) => void flushAndSwitchDate(dk)}
                onPinRibbonHere={handlePinRibbonHere}
              />
            </div>

            {/* Mobile / Portrait Tablet Write | Sketch Switcher */}
            <div
              className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-[#E5DBCE] rounded-lg mb-3"
              role="tablist"
              aria-label="Switch between writing and sketching pages"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePageTab === 'write'}
                onClick={() => setMobilePageTab('write')}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  mobilePageTab === 'write'
                    ? 'bg-[#FBF8F4] text-[#3A241A] shadow-sm'
                    : 'text-[#5C3F31]'
                }`}
              >
                <PenLine className="w-4 h-4" aria-hidden="true" />
                <span>Write</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePageTab === 'doodle'}
                onClick={() => setMobilePageTab('doodle')}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  mobilePageTab === 'doodle'
                    ? 'bg-[#FBF8F4] text-[#3A241A] shadow-sm'
                    : 'text-[#5C3F31]'
                }`}
              >
                <Feather className="w-4 h-4" aria-hidden="true" />
                <span>Doodle</span>
              </button>
            </div>

            {/* Open Hardcover Two-Page Spread */}
            <div className="relative rounded-xl bg-[#FBF8F4] journal-spread-shadow overflow-hidden grid grid-cols-1 lg:grid-cols-2 lg:divide-x lg:divide-[#D8CCC0]">
              <div className={mobilePageTab === 'write' ? 'block' : 'hidden lg:block'}>
                <WritingPage
                  entry={entry}
                  saveStatus={saveStatus}
                  onChange={handleEntryChange}
                  onSaveFavoriteVerse={handleAddFavoriteVerse}
                />
              </div>

              <div className={mobilePageTab === 'doodle' || doodleExpanded ? 'block' : 'hidden lg:block'}>
                <DoodlePage
                  ref={doodleRef}
                  dateKey={currentDateKey}
                  initialDataUrl={entry.doodleDataUrl}
                  paperStyle={entry.paperStyle}
                  expanded={doodleExpanded}
                  onToggleExpand={() => setDoodleExpanded((prev) => !prev)}
                  onPaperStyleChange={handlePaperStyleChange}
                  onDoodleChange={handleDoodleChange}
                />
              </div>
            </div>
          </main>
        </div>
      )}

      {/* Slide-Over Drawers */}
      <Drawers
        activeDrawer={activeDrawer}
        currentDateKey={currentDateKey}
        summaries={summaries}
        ribbons={ribbons}
        reminders={reminders}
        notificationPermission={notificationPermission}
        onClose={() => setActiveDrawer(null)}
        onSelectDate={(dk) => void flushAndSwitchDate(dk)}
        onUpdateRibbonLabel={handleUpdateRibbonLabel}
        onPinRibbonHere={handlePinRibbonHere}
        onUpdateReminders={handleUpdateReminders}
        onRequestBrowserPermission={handleRequestBrowserPermission}
        onPreviewNotification={() => {
          void triggerDailyVerseReminder(false);
          setActiveDrawer(null);
        }}
        onAddFavoriteVerse={handleAddFavoriteVerse}
        onRemoveFavoriteVerse={handleRemoveFavoriteVerse}
      />

      {/* Offline Status Notice */}
      <OfflineIndicator />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-md bg-[#3A241A] text-[#FBF8F4] text-xs font-medium shadow-lg whitespace-nowrap animate-page-settle"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
