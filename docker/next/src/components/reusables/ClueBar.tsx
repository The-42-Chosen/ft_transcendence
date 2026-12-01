"use client";

import { useClue } from "@/components/reusables/ClueContext";
import { useLanguage } from "@/i18n/LanguageContext";

export default function ClueBar() {
  const { clue } = useClue();
  const { t } = useLanguage();
  const g = t.game;

  return (
    <div className="mt-1.5 flex flex-col gap-2 text-left sm:mt-6 md:mt-3">
      <p className="pl-4 text-xs font-semibold uppercase tracking-widest text-amber-900/70 max-sm:hidden">
        {g.currentClue}
      </p>
      <div
        aria-live="polite"
        className="flex min-h-11 items-center gap-2 rounded-full bg-white/70 p-1 shadow-inner sm:min-h-15 sm:p-2 ring-1 ring-amber-900/10"
      >
        {clue ? (
          <>
            <span className="min-w-0 flex-1 truncate px-4 text-lg font-semibold uppercase tracking-wide text-amber-950">
              {clue.word}
            </span>
            <span
              aria-label={g.wordsCount.replace("{count}", String(clue.count))}
              className="flex h-9 w-12 items-center justify-center rounded-full bg-amber-500 sm:h-11 sm:w-16 text-lg font-bold text-white"
            >
              {clue.count}
            </span>
          </>
        ) : (
          <span className="px-4 italic text-amber-900/40">{g.waitingSpymaster}</span>
        )}
      </div>
    </div>
  );
}