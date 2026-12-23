export type DoodlePaperStyle = 'blank' | 'dotted' | 'lined';

export type DoodleTool = 'pen' | 'brush' | 'highlighter' | 'eraser';

export interface PetitionItem {
  id: string;
  text: string;
  answered: boolean;
}

export interface DailyEntry {
  dateKey: string; // YYYY-MM-DD strictly within 2027-01-01..2027-12-31
  scriptureReference: string;
  scriptureVerse: string;
  gratitudeItems: [string, string, string];
  gratitudeNotes: string;
  scriptureReflection: string;
  petitions: PetitionItem[];
  doodleDataUrl: string | null;
  paperStyle: DoodlePaperStyle;
  updatedAt: string;
}

export interface DailyEntrySummary {
  hasWriting: boolean;
  hasScripture: boolean;
  hasDoodle: boolean;
  previewText: string;
}

export type RibbonColorId = 'espresso' | 'gold' | 'rose-taupe';

export interface BookmarkRibbon {
  id: string;
  label: string;
  dateKey: string;
  colorId: RibbonColorId;
}

export interface FavoriteVerse {
  id: string;
  reference: string;
  text: string;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:MM 24h local time
  lastNotifiedDate: string | null; // YYYY-MM-DD local calendar day
  favoriteVerses: FavoriteVerse[];
}

export type ActiveDrawer = 'calendar' | 'bookmarks' | 'reminders' | null;

export interface NotificationBannerState {
  visible: boolean;
  dateKey: string;
  reference: string;
  text: string;
  source: 'entry' | 'favorite' | 'empty';
}
