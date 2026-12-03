"use client";

import { useClue } from "@/components/reusables/ClueContext";
import EndTurnButton from "@/components/reusables/EndTurnButton";
import GameOverSetup from "@/components/reusables/GameOverSetup";
import Leave from "@/components/reusables/Leave";
import TurnIndicator from "@/components/reusables/TurnIndicator";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
	roomCode: string;
	type: "agent" | "spymaster" | "spectator";
	team: "red" | "blue" | "spectator";
};

// Same layout as the lobby footer: leave on the left, turn in the middle, action on the right.
// Always on one line: when the board is narrow the controls get compact instead of stacking.
// Every control has the same height so that nothing moves when the turn changes.
export default function BoardFooter({ roomCode, type, team }: Parameters) {
	const { seat, clue, turn, revealed } = useClue();
	const { t } = useLanguage();
	const g = t.game;
	const wr = t.waitingRoom;

	const hint = type !== "agent"
		? ""
		: revealed
			? g.gameOver
			: team !== turn
				? g.teamPlaying.replace("{team}", turn === "red" ? wr.redAdj : wr.blueAdj)
				: !clue
					? g.waitClue
					: g.doneGuessing;

	return (
		<footer className="@container mt-1.5 border-t border-amber-300/60 pt-1.5 sm:mt-8 sm:pt-6 md:mt-3 md:pt-3">
			<div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 @2xl:gap-4">
				<Leave
					roomCode={roomCode}
					seat={seat}
					gameOver={revealed !== null}
					className="justify-self-start px-3 @2xl:px-5"
					labelClassName="sr-only @2xl:not-sr-only"
				/>
				<TurnIndicator/>
				{revealed ? (
					<GameOverSetup className="justify-self-end whitespace-nowrap px-4 text-base tracking-wider @2xl:px-8 @2xl:text-xl @2xl:tracking-widest"/>
				) : type === "agent" ? (
					<EndTurnButton
						team={team}
						className="justify-self-end whitespace-nowrap px-3 text-base tracking-wider @md:px-4 @2xl:px-8 @2xl:text-xl @2xl:tracking-widest"
						labelClassName="sr-only @md:not-sr-only"
					/>
				) : (
					<span aria-hidden="true"/>
				)}
			</div>
			<p className="mt-1 min-h-4 text-center font-agent text-xs text-black/45 sm:mt-3 md:mt-1">{hint}</p>
		</footer>
	);
}
