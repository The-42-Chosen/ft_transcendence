"use client";

import { useClue } from "@/components/reusables/ClueContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import Button from "./Button";

type Parameters = {
    team: "red" | "blue" | "spectator";
    className?: string;
    labelClassName?: string;
};

export default function EndTurnButton({ team, className, labelClassName }: Parameters) {
    const { clue, turn, endTurn, revealed } = useClue();
    const { t } = useLanguage();

    return (
        <Button
            onClick={endTurn}
            disabled={team !== turn || !clue || revealed !== null}
            variant="action"
            className={cn("flex h-11 items-center gap-2 px-8 py-0 text-xl", className)}
            title={t.game.endTurn}
        >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 4 10 8-10 8V4zM19 5v14"/>
            </svg>
            <span className={labelClassName}>{t.game.endTurn}</span>
        </Button>
    );
}
