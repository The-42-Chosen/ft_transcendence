"use client";

import { useClue, type TeamTurn } from "@/components/reusables/ClueContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";

const teamChipClass: Record<TeamTurn, string> = {
	red: "bg-(--color-brand-red) text-white",
	blue: "bg-(--color-brand-blue) text-white",
};

const teamDotClass: Record<TeamTurn, string> = {
	red: "bg-(--color-brand-red)",
	blue: "bg-(--color-brand-blue)",
};

// Shows which team plays and which role must act: the spymaster (clue) or the operatives (guesses)
export default function TurnIndicator({ className }: { className?: string }) {
	const { seat, turn, clue, winner, revealed, remaining } = useClue();
	const { t } = useLanguage();
	const g = t.game;
	const wr = t.waitingRoom;

	const over = revealed !== null;
	const team = over && winner ? winner : turn;
	const role = clue ? "operative" : "spymaster";
	const myTurn = !over && seat === `${turn}-${role}`;

	return (
		<div
			aria-live="polite"
			className={cn("flex h-11 items-center gap-1 rounded-full bg-white/70 p-1 shadow-sm ring-1 ring-amber-300/70", className)}
		>
			<span className="flex items-center gap-2 pl-2 pr-1 font-agent text-xs uppercase tracking-widest text-amber-900/60 @2xl:pl-3 @2xl:pr-2">
				<span aria-hidden="true" className="relative flex size-2.5">
					{!over && <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", teamDotClass[team])}/>}
					<span className={cn("relative inline-flex size-2.5 rounded-full", teamDotClass[team])}/>
				</span>
				<span className="sr-only @2xl:not-sr-only">{over ? g.winner : g.turn}</span>
			</span>
			<span className={cn("flex h-9 items-center whitespace-nowrap rounded-full px-3 font-display text-base @2xl:px-4 tracking-widest uppercase shadow-sm", teamChipClass[team], myTurn && "ring-2 ring-amber-400 ring-offset-2 ring-offset-white")}>
				<span className="@2xl:hidden">{wr[team]}</span>
				<span className="hidden @2xl:inline">{team === "red" ? wr.redTeam : wr.blueTeam}</span>
			</span>
			{!over && (
				<span className={cn("hidden whitespace-nowrap pr-3 pl-2 font-agent text-sm @md:inline", myTurn ? "font-semibold text-amber-950" : "text-amber-900/70")}>
					{myTurn ? g.yourTurn : role === "spymaster" ? g.turnSpymaster : wr.operatives}
				</span>
			)}
			<span
				aria-label={`${g.wordsLeft} : ${wr.red} ${remaining.red}, ${wr.blue} ${remaining.blue}`}
				className="flex items-center gap-1 pr-3 pl-1 font-display text-lg leading-none sm:hidden md:flex xl:hidden"
			>
				<span className="text-(--color-brand-red)">{remaining.red}</span>
				<span aria-hidden="true" className="text-amber-900/30">·</span>
				<span className="text-(--color-brand-blue)">{remaining.blue}</span>
			</span>
		</div>
	);
}
