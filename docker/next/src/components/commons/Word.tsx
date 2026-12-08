"use client";

import { useRef } from "react";
import { MemberAvatar } from "@/components/commons/TeamPanelSide";
import { cn } from "@/lib/cn";
import CardLabel, { cardShapeClass } from "@/components/reusables/CardLabel";
import { useClue } from "@/components/reusables/ClueContext";
import { cardColorClasses } from "@/lib/lobby";
import ShotgunReveal, { cardShakeAnimation, useShotgunBlast } from "@/components/reusables/ShotgunReveal";

type WordProps = {
  text: string;
  readOnly?: boolean;
  index: number;
};

export default function Word({ text, readOnly = false, index }: WordProps) {
  const { seat, turn, clue, cards, found, guess, picks, pick, playerId, lobby } = useClue();
  const cardRef = useRef<HTMLElement>(null);
  const [blasting, blastDone] = useShotgunBlast(found[index] ?? false);
  const pickers = (picks[index] ?? [])
    .map((id) => lobby.players.find((player) => player.id === id))
    .filter((player): player is NonNullable<typeof player> => player !== undefined);
  const selected = playerId !== null && pickers.some((player) => player.id === playerId);

  const shownColor = cards[index] ?? null;
  const isMyTurn = seat === `${turn}-operative`;
  const waitingForClue = !clue && !lobby.aiTeams.includes(turn);
  const locked = readOnly || shownColor !== null || !isMyTurn || waitingForClue;

  return (
    <article
      ref={cardRef}
      style={blasting ? { animation: cardShakeAnimation } : undefined}
      onClick={locked ? undefined : () => pick(index, !selected)}
      className={cn(
        cardShapeClass, "relative flex items-center justify-center overflow-hidden transition",
        locked ? "cursor-default select-none" : "word cursor-pointer",
        shownColor ? cardColorClasses[shownColor] : cn("word-card word-hidden", selected && "outline-2 -outline-offset-2 outline-amber-400 sm:outline-4 sm:-outline-offset-4"),
        blasting && "spas-card-shake"
      )}
    >
      {selected && !locked && (
        <p
          className="absolute top-0.5 right-0.5 z-10 flex size-5 items-center justify-center rounded-full bg-amber-400 text-xs text-amber-950 shadow-md sm:top-1.5 sm:right-1.5 sm:size-7 sm:text-sm"
          onClick={async (e) => {
            e.stopPropagation();
            await guess(text);
            pick(index, false);
          }}
        >
          ✔
        </p>
      )}
      {!shownColor && pickers.length > 0 && (
        <span className="absolute bottom-0.5 left-0.5 z-10 flex -space-x-1.5 sm:bottom-1.5 sm:left-1.5 sm:-space-x-2">
          {pickers.slice(0, 4).map((player) => (
            <span key={player.id} title={player.name} className="rounded-full ring-2 ring-white/80">
              <MemberAvatar member={player} size={20} />
            </span>
          ))}
        </span>
      )}
      <CardLabel text={text}/>
      {blasting && (
        <ShotgunReveal anchorRef={cardRef} text={text} coverClassName="word-card word-hidden" onDone={blastDone} />
      )}
    </article>
  );
}
