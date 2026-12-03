"use client";

import { useId, useState, type FormEvent } from "react";
import { useClue } from "@/components/reusables/ClueContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { CLUE_MAX } from "@/lib/clue";

export default function ClueForm() {
  const [word, setWord] = useState("");
  const [count, setCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const clueId = useId();
  const { seat, turn, clue, revealed, giveClue } = useClue();
  const { t } = useLanguage();
  const g = t.game;

  const canGive = seat === `${turn}-spymaster` && !clue && !revealed;

  function translateClueError(serverError: string) {
    if (serverError === "The clue must be one word") {
      return g.clueErrorOneWord;
    }
    if (serverError === "The clue cannot be a word of the board") {
      return g.clueErrorBoardWord;
    }
    if (serverError.startsWith("The clue cannot be longer than")) {
      return g.clueErrorTooLong;
    }
    return g.clueErrorGeneric;
  }

  async function sendClue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = word.trim();
    if (!trimmed || !canGive) {
      return;
    }
    if (!/^[\p{L}'-]+$/u.test(trimmed)) {
      setError(g.clueErrorOneWord);
      return;
    }
    setError(null);
    setSending(true);
    // The server checks the clue and sends it to every player of the room
    const result = await giveClue(trimmed, count);
    setSending(false);
    if (result.error) {
      setError(translateClueError(result.error));
    } else {
      setError(null);
      setWord("");
    }
  }

  return (
    <form onSubmit={sendClue} className="mt-1.5 flex flex-col gap-2 text-left sm:mt-6 md:mt-3">
      <label htmlFor={clueId} className="pl-4 text-xs font-semibold uppercase tracking-widest text-amber-900/70 max-sm:sr-only">
        {g.giveClue}
      </label>
      <fieldset disabled={!canGive || sending} className="flex min-h-11 min-w-0 items-center gap-2 rounded-full bg-white p-1 sm:min-h-15 sm:p-2 shadow-md ring-1 ring-amber-900/10 focus-within:ring-2 focus-within:ring-amber-500 disabled:opacity-50">
        <input
          id={clueId}
          value={word}
          type="text"
          name="clue"
          required
          maxLength={CLUE_MAX}
          autoComplete="off"
          placeholder={g.oneWord}
          onChange={(event) => setWord(event.target.value)}
          className="w-0 min-w-0 flex-1 bg-transparent px-3 py-2 text-lg sm:px-4 font-semibold uppercase tracking-wide text-amber-950 placeholder:normal-case placeholder:font-normal placeholder:text-amber-900/40 focus:outline-none"
        />
        <select
          name="count"
          value={count}
          onChange={(event) => setCount(Number(event.target.value))}
          aria-label={g.numberOfWords}
          className="h-9 w-14 shrink-0 sm:h-11 cursor-pointer rounded-full sm:w-16 bg-amber-100 text-center text-lg font-bold text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          {Array.from({ length: 10 }, (_, n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <button
          type="submit"
          className="h-9 shrink-0 rounded-full bg-amber-500 sm:h-11 px-4 font-semibold sm:px-6 text-white transition-colors hover:bg-amber-600 active:bg-amber-700"
        >
          {g.send}
        </button>
      </fieldset>
      {error && <p role="alert" className="pl-4 text-sm text-red-700">{error}</p>}
    </form>
  );
}