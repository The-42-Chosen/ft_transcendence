"use client";

import { useRef } from "react";
import { MemberAvatar } from "@/components/commons/TeamPanelSide";
import { cn } from "@/lib/cn";
import CardLabel, { cardShapeClass } from "@/components/reusables/CardLabel";
import { useClue } from "@/components/reusables/ClueContext";
import { cardColorClasses } from "@/lib/lobby";
import type { CardColor } from "@/lib/words";
import ShotgunReveal, { cardShakeAnimation, useShotgunBlast } from "@/components/reusables/ShotgunReveal";

type Parameters = {
	text: string;
	index: number;
	color: CardColor;
};

const hiddenColorClasses: Record<CardColor, string> = {
	red: "bg-[rgb(var(--rgb-brand-red)/0.6)] text-black",
	blue: "bg-[rgb(var(--rgb-brand-blue)/0.6)] text-black",
	neutral: "bg-[rgba(253,230,138,0.75)] text-black",
	assassin: "bg-[rgba(0,0,0,0.45)] text-white",
};

export default function SpymasterCard({text, index, color}: Parameters) {
	const { found, picks, lobby } = useClue();
	const isFound = found[index] ?? false;
	const cardRef = useRef<HTMLElement>(null);
	const [blasting, blastDone] = useShotgunBlast(isFound);
	const pickers = (picks[index] ?? [])
		.map((id) => lobby.players.find((player) => player.id === id))
		.filter((player): player is NonNullable<typeof player> => player !== undefined);

	return (
		<article
			ref={cardRef}
			style={blasting ? { animation: cardShakeAnimation } : undefined}
			className={cn(
				cardShapeClass, "relative flex items-center justify-center overflow-hidden",
				isFound ? cardColorClasses[color] : hiddenColorClasses[color],
				blasting ? "spas-card-shake" : "transition-colors"
			)}
		>
			{!isFound && pickers.length > 0 && (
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
				<ShotgunReveal anchorRef={cardRef} text={text} coverClassName={hiddenColorClasses[color]} onDone={blastDone} />
			)}
		</article>
	);
}
