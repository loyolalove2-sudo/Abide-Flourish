import { useState } from 'react';
import { Check, Plus, Trash2, BookmarkPlus } from 'lucide-react';
import { DailyEntry } from '../types/journal';
import { formatReadableDate, getDayOfYear, TOTAL_DAYS_2027 } from '../utils/dates2027';

interface WritingPageProps {
  entry: DailyEntry;
  saveStatus: 'saved' | 'saving';
  onChange: (patch: Partial<DailyEntry>) => void;
  onSaveFavoriteVerse: (reference: string, text: string) => void;
}

export function WritingPage({
  entry,
  saveStatus,
  onChange,
  onSaveFavoriteVerse,
}: WritingPageProps) {
  const [newPetition, setNewPetition] = useState('');
  const dateInfo = formatReadableDate(entry.dateKey);
  const dayNumber = getDayOfYear(entry.dateKey);

  const handleGratitudeChange = (index: 0 | 1 | 2, value: string) => {
    const next: [string, string, string] = [...entry.gratitudeItems] as [string, string, string];
    next[index] = value;
    onChange({ gratitudeItems: next });
  };

  const handleAddPetition = () => {
    const trimmed = newPetition.trim();
    if (!trimmed) return;
    const id = `pet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onChange({
      petitions: [...entry.petitions, { id, text: trimmed, answered: false }],
    });
    setNewPetition('');
  };

  const handleTogglePetition = (id: string) => {
    onChange({
      petitions: entry.petitions.map((p) =>
        p.id === id ? { ...p, answered: !p.answered } : p,
      ),
    });
  };

  const handleDeletePetition = (id: string) => {
    onChange({
      petitions: entry.petitions.filter((p) => p.id !== id),
    });
  };

  const handleUpdatePetitionText = (id: string, text: string) => {
    onChange({
      petitions: entry.petitions.map((p) => (p.id === id ? { ...p, text } : p)),
    });
  };

  const canSaveFavorite = entry.scriptureVerse.trim().length > 0;

  return (
    <section
      aria-label={`Prayer journal writing page for ${dateInfo.full}`}
      className="flex flex-col h-full bg-[#FBF8F4] px-6 py-7 sm:px-9 sm:py-9 lg:px-10 lg:py-10 journal-gutter-left"
    >
      {/* Page Date Header */}
      <header className="border-b border-[#D8CCC0] pb-5">
        <div className="flex items-center justify-between gap-4 text-xs text-[#785B4C] tabular-nums">
          <span>
            {dateInfo.weekday}
            <span className="mx-2" aria-hidden="true">·</span>
            Day {dayNumber} of {TOTAL_DAYS_2027}
          </span>
          <span className="italic" aria-live="polite">
            {saveStatus === 'saving' ? 'Saving...' : 'Saved locally'}
          </span>
        </div>

        <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-medium leading-[1.08] text-[#3A241A] mt-2 [text-wrap:balance]">
          {dateInfo.monthName} {dateInfo.day}, {dateInfo.year}
        </h1>
      </header>

      {/* Scripture of the Day (Self-Entered) */}
      <div className="mt-6 bg-[#F3EDE4]/70 border border-[#E2D8CB] rounded-lg px-5 py-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <label
            htmlFor="scripture-reference"
            className="font-display text-lg font-semibold text-[#3A241A]"
          >
            Today&rsquo;s Scripture
          </label>
          {canSaveFavorite && (
            <button
              type="button"
              onClick={() =>
                onSaveFavoriteVerse(entry.scriptureReference.trim(), entry.scriptureVerse.trim())
              }
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs text-[#785B4C] hover:text-[#3A241A] transition-colors cursor-pointer"
              title="Add this verse to your reminder fallback list"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save for reminders</span>
            </button>
          )}
        </div>

        <input
          id="scripture-reference"
          type="text"
          value={entry.scriptureReference}
          onChange={(e) => onChange({ scriptureReference: e.target.value })}
          placeholder="Verse reference (for example, Psalm 23:1–3)"
          className="writing-line-input w-full mt-2 py-2 text-sm text-[#5C3F31] placeholder:text-[#9A8070]"
        />

        <textarea
          aria-label="Daily Scripture verse text"
          value={entry.scriptureVerse}
          onChange={(e) => onChange({ scriptureVerse: e.target.value })}
          placeholder="Type the verse you are meditating on today..."
          rows={3}
          className="w-full mt-3 bg-transparent font-display text-[19px] italic leading-relaxed text-[#3A241A] placeholder:text-[#9A8070] placeholder:italic resize-y focus:outline-none min-h-[76px]"
        />
      </div>

      {/* Gratitude Prompt */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#E6DDD1] pb-2">
          <h2 className="font-display text-2xl font-medium text-[#3A241A]">Gratitude</h2>
          <span className="font-body text-xs italic text-[#785B4C]">
            Three quiet mercies from today
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {([0, 1, 2] as const).map((idx) => (
            <div key={idx} className="flex items-center gap-3">
              <span
                className="font-display text-lg font-medium text-[#A68145] tabular-nums w-5 shrink-0"
                aria-hidden="true"
              >
                {idx + 1}.
              </span>
              <input
                type="text"
                aria-label={`Gratitude item ${idx + 1}`}
                value={entry.gratitudeItems[idx]}
                onChange={(e) => handleGratitudeChange(idx, e.target.value)}
                placeholder={
                  idx === 0
                    ? 'Something small that brought peace...'
                    : idx === 1
                      ? 'Someone I am thankful for...'
                      : 'A blessing I noticed today...'
                }
                className="writing-line-input flex-1 min-h-[40px] py-1.5 text-[15px] text-[#3A241A] placeholder:text-[#A38B7C]"
              />
            </div>
          ))}
        </div>

        <textarea
          aria-label="Additional gratitude notes"
          value={entry.gratitudeNotes}
          onChange={(e) => onChange({ gratitudeNotes: e.target.value })}
          placeholder="Further notes of thanksgiving (optional)..."
          rows={2}
          className="w-full mt-3 bg-transparent border-b border-[#E6DDD1] focus:border-[#A68145] py-2 text-[14.5px] leading-relaxed text-[#5C3F31] placeholder:text-[#A38B7C] resize-y focus:outline-none"
        />
      </div>

      {/* Scripture Reflection Prompt */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#E6DDD1] pb-2">
          <h2 className="font-display text-2xl font-medium text-[#3A241A]">
            Scripture Reflection
          </h2>
          <span className="font-body text-xs italic text-[#785B4C]">
            What spoke to my heart
          </span>
        </div>

        <textarea
          aria-label="Scripture reflection"
          value={entry.scriptureReflection}
          onChange={(e) => onChange({ scriptureReflection: e.target.value })}
          placeholder="Reflect on how today's verse meets you where you are..."
          rows={5}
          className="w-full mt-4 bg-[#FBF8F4] border border-[#E6DDD1] focus:border-[#A68145] rounded-md px-4 py-3 text-[15px] leading-[1.7] text-[#3A241A] placeholder:text-[#A38B7C] resize-y focus:outline-none transition-colors min-h-[132px]"
        />
      </div>

      {/* Personal Petitions Prompt */}
      <div className="mt-8 flex-1 flex flex-col">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#E6DDD1] pb-2">
          <h2 className="font-display text-2xl font-medium text-[#3A241A]">
            Personal Petitions
          </h2>
          <span className="font-body text-xs italic text-[#785B4C]">
            Prayers held before God
          </span>
        </div>

        {/* Add Petition Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddPetition();
          }}
          className="mt-4 flex items-center gap-2"
        >
          <input
            type="text"
            value={newPetition}
            onChange={(e) => setNewPetition(e.target.value)}
            placeholder="Write a prayer request and tap Add..."
            aria-label="New personal petition"
            className="writing-line-input flex-1 min-h-[44px] py-2 text-[15px] text-[#3A241A] placeholder:text-[#A38B7C]"
          />
          <button
            type="submit"
            disabled={!newPetition.trim()}
            className="min-h-[44px] px-4 inline-flex items-center gap-1.5 text-xs font-medium bg-[#EAE1D4] text-[#3A241A] hover:bg-[#DFD3C2] disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>

        {/* Petitions List */}
        {entry.petitions.length === 0 ? (
          <p className="mt-4 font-body text-sm italic text-[#8A6E5E]">
            No petitions added for this day yet. List names, needs, or quiet hopes above.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#EDE4D8]">
            {entry.petitions.map((petition) => (
              <li
                key={petition.id}
                className="flex items-start gap-3 py-2.5 group"
              >
                <button
                  type="button"
                  onClick={() => handleTogglePetition(petition.id)}
                  aria-label={
                    petition.answered
                      ? `Mark petition unanswered: ${petition.text}`
                      : `Mark petition answered: ${petition.text}`
                  }
                  aria-pressed={petition.answered}
                  className={`mt-1 min-w-[24px] min-h-[24px] w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    petition.answered
                      ? 'bg-[#A68145] border-[#A68145] text-[#FBF8F4]'
                      : 'border-[#BFA995] hover:border-[#A68145] bg-transparent'
                  }`}
                >
                  {petition.answered && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={petition.text}
                    onChange={(e) => handleUpdatePetitionText(petition.id, e.target.value)}
                    aria-label="Edit petition text"
                    className={`w-full bg-transparent text-[15px] leading-snug focus:outline-none py-0.5 ${
                      petition.answered
                        ? 'line-through text-[#8A6E5E]'
                        : 'text-[#3A241A]'
                    }`}
                  />
                  {petition.answered && (
                    <span className="block text-[11px] italic text-[#A68145] mt-0.5">
                      Answered
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeletePetition(petition.id)}
                  aria-label={`Remove petition: ${petition.text}`}
                  className="min-w-[36px] min-h-[36px] -mt-1 flex items-center justify-center text-[#9A8070] hover:text-[#3A241A] rounded-md hover:bg-[#EAE1D4]/70 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Subtle Folio Footer */}
      <footer className="mt-8 pt-4 border-t border-[#EDE4D8] flex items-center justify-between text-xs text-[#8A6E5E] tabular-nums">
        <span>{dateInfo.short}</span>
        <span>Page {dayNumber}</span>
      </footer>
    </section>
  );
}
