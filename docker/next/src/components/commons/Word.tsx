"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import CardLabel, { cardShapeClass } from "@/components/reusables/CardLabel";
import { useClue } from "@/components/reusables/ClueContext";
import { cardColorClasses } from "@/lib/lobby";

type WordProps = {
  text: string;
  readOnly?: boolean;
  index: number;
};

export default function Word({ text, readOnly = false, index }: WordProps) {
  const [selected, setSelected] = useState(false);
  const { seat, turn, cards, guess } = useClue();

  const shownColor = cards[index] ?? null;
  const [revealedOnLoad] = useState(shownColor !== null);
  const isMyTurn = seat === `${turn}-operative`;
  const locked = readOnly || shownColor !== null || !isMyTurn;

  return (
    <article
      onClick={locked ? undefined : () => setSelected((prev) => !prev)}
      className={cn(
        cardShapeClass, "relative flex items-center justify-center overflow-hidden transition",
        locked ? "cursor-default select-none" : "word cursor-pointer",
        shownColor ? cardColorClasses[shownColor] : cn("word-card word-hidden", selected && "outline-2 -outline-offset-2 outline-amber-400 sm:outline-4 sm:-outline-offset-4"),
        shownColor && !revealedOnLoad && "animate-flip-horizontal motion-reduce:animate-none"
      )}
    >
      {selected && !locked && (
        <p
          className="absolute top-0.5 right-0.5 z-10 flex size-5 items-center justify-center rounded-full bg-amber-400 text-xs text-amber-950 shadow-md sm:top-1.5 sm:right-1.5 sm:size-7 sm:text-sm"
          onClick={async (e) => {
            e.stopPropagation();
            await guess(text);
            setSelected(false);
          }}
        >
          ✔
        </p>
      )}
      <CardLabel text={text}/>
    </article>
  );
}
