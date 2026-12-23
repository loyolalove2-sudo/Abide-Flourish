import {
  BookmarkRibbon,
  DailyEntry,
  DailyEntrySummary,
  ReminderSettings,
} from '../types/journal';
import { getInitial2027DateKey, isValid2027DateKey } from './dates2027';

const DB_NAME = 'prayer-journal-2027';
const DB_VERSION = 1;
const STORE_ENTRIES = 'entries';

const LS_KEY_LAST_DATE = 'pj2027_last_date';
const LS_KEY_RIBBONS = 'pj2027_ribbons';
const LS_KEY_REMINDERS = 'pj2027_reminders';
const LS_KEY_ENTRY_FALLBACK_PREFIX = 'pj2027_entry_';

export const DEFAULT_RIBBONS: BookmarkRibbon[] = [
  {
    id: 'ribbon-1',
    label: 'Today',
    dateKey: '2027-01-01',
    colorId: 'espresso',
  },
  {
    id: 'ribbon-2',
    label: 'Gratitude',
    dateKey: '2027-01-01',
    colorId: 'gold',
  },
  {
    id: 'ribbon-3',
    label: 'Petitions',
    dateKey: '2027-01-01',
    colorId: 'rose-taupe',
  },
];

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  time: '07:30',
  lastNotifiedDate: null,
  favoriteVerses: [],
};

export function createEmptyEntry(dateKey: string): DailyEntry {
  return {
    dateKey,
    scriptureReference: '',
    scriptureVerse: '',
    gratitudeItems: ['', '', ''],
    gratitudeNotes: '',
    scriptureReflection: '',
    petitions: [],
    doodleDataUrl: null,
    paperStyle: 'dotted',
    updatedAt: '',
  };
}

export function summarizeEntry(entry: DailyEntry): DailyEntrySummary {
  const hasScripture = Boolean(entry.scriptureVerse.trim() || entry.scriptureReference.trim());
  const hasGratitude =
    entry.gratitudeItems.some((item) => item.trim().length > 0) ||
    entry.gratitudeNotes.trim().length > 0;
  const hasReflection = entry.scriptureReflection.trim().length > 0;
  const hasPetitions = entry.petitions.some((p) => p.text.trim().length > 0);
  const hasWriting = hasScripture || hasGratitude || hasReflection || hasPetitions;
  const hasDoodle = Boolean(entry.doodleDataUrl);

  const previewText =
    entry.scriptureReference.trim() ||
    entry.gratitudeItems.find((item) => item.trim())?.trim() ||
    entry.scriptureReflection.trim() ||
    entry.petitions.find((p) => p.text.trim())?.text.trim() ||
    (hasDoodle ? 'Sketch saved' : '');

  return {
    hasWriting,
    hasScripture,
    hasDoodle,
    previewText: previewText.length > 64 ? `${previewText.slice(0, 61)}...` : previewText,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        db.createObjectStore(STORE_ENTRIES, { keyPath: 'dateKey' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDB().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function loadEntry(dateKey: string): Promise<DailyEntry> {
  try {
    const db = await getDB();
    return await new Promise<DailyEntry>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, 'readonly');
      const store = tx.objectStore(STORE_ENTRIES);
      const req = store.get(dateKey);
      req.onsuccess = () => {
        const found = req.result as DailyEntry | undefined;
        if (found) {
          resolve({
            ...createEmptyEntry(dateKey),
            ...found,
            gratitudeItems: [
              found.gratitudeItems?.[0] ?? '',
              found.gratitudeItems?.[1] ?? '',
              found.gratitudeItems?.[2] ?? '',
            ],
            petitions: Array.isArray(found.petitions) ? found.petitions : [],
          });
        } else {
          resolve(createEmptyEntry(dateKey));
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(`${LS_KEY_ENTRY_FALLBACK_PREFIX}${dateKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as DailyEntry;
        return { ...createEmptyEntry(dateKey), ...parsed };
      }
    } catch {
      // ignore storage read errors
    }
    return createEmptyEntry(dateKey);
  }
}

export async function saveEntry(entry: DailyEntry): Promise<void> {
  const toStore: DailyEntry = {
    ...entry,
    updatedAt: new Date().toISOString(),
  };

  try {
    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, 'readwrite');
      const store = tx.objectStore(STORE_ENTRIES);
      const summary = summarizeEntry(toStore);
      if (!summary.hasWriting && !summary.hasDoodle && toStore.paperStyle === 'dotted') {
        store.delete(toStore.dateKey);
      } else {
        store.put(toStore);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(
        `${LS_KEY_ENTRY_FALLBACK_PREFIX}${toStore.dateKey}`,
        JSON.stringify(toStore),
      );
    } catch {
      // ignore quota errors in fallback mode
    }
  }
}

export async function loadAllSummaries(): Promise<Record<string, DailyEntrySummary>> {
  const result: Record<string, DailyEntrySummary> = {};
  try {
    const db = await getDB();
    const entries = await new Promise<DailyEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, 'readonly');
      const store = tx.objectStore(STORE_ENTRIES);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as DailyEntry[]) || []);
      req.onerror = () => reject(req.error);
    });
    for (const entry of entries) {
      if (isValid2027DateKey(entry.dateKey)) {
        const summary = summarizeEntry(entry);
        if (summary.hasWriting || summary.hasDoodle) {
          result[entry.dateKey] = summary;
        }
      }
    }
  } catch {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(LS_KEY_ENTRY_FALLBACK_PREFIX)) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw) as DailyEntry;
            if (isValid2027DateKey(parsed.dateKey)) {
              const summary = summarizeEntry(parsed);
              if (summary.hasWriting || summary.hasDoodle) {
                result[parsed.dateKey] = summary;
              }
            }
          }
        }
      }
    } catch {
      // ignore fallback errors
    }
  }
  return result;
}

export function loadLastDate(): string {
  try {
    const saved = localStorage.getItem(LS_KEY_LAST_DATE);
    if (isValid2027DateKey(saved)) return saved;
  } catch {
    // ignore
  }
  return getInitial2027DateKey();
}

export function saveLastDate(dateKey: string): void {
  try {
    localStorage.setItem(LS_KEY_LAST_DATE, dateKey);
  } catch {
    // ignore
  }
}

export function loadRibbons(): BookmarkRibbon[] {
  try {
    const raw = localStorage.getItem(LS_KEY_RIBBONS);
    if (raw) {
      const parsed = JSON.parse(raw) as BookmarkRibbon[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((r, idx) => ({
          id: r.id || DEFAULT_RIBBONS[idx]?.id || `ribbon-${idx + 1}`,
          label: typeof r.label === 'string' && r.label.trim() ? r.label : DEFAULT_RIBBONS[idx]?.label || 'Bookmark',
          dateKey: isValid2027DateKey(r.dateKey) ? r.dateKey : '2027-01-01',
          colorId: r.colorId === 'gold' || r.colorId === 'rose-taupe' ? r.colorId : 'espresso',
        }));
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_RIBBONS;
}

export function saveRibbons(ribbons: BookmarkRibbon[]): void {
  try {
    localStorage.setItem(LS_KEY_RIBBONS, JSON.stringify(ribbons));
  } catch {
    // ignore
  }
}

export function loadReminders(): ReminderSettings {
  try {
    const raw = localStorage.getItem(LS_KEY_REMINDERS);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
      return {
        enabled: Boolean(parsed.enabled),
        time: typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time) ? parsed.time : '07:30',
        lastNotifiedDate: typeof parsed.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : null,
        favoriteVerses: Array.isArray(parsed.favoriteVerses) ? parsed.favoriteVerses : [],
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_REMINDERS;
}

export function saveReminders(settings: ReminderSettings): void {
  try {
    localStorage.setItem(LS_KEY_REMINDERS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
