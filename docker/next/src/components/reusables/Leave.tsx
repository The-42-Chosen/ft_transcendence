"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "./Button";
import Modal from "./Modal";
import { cn } from "@/lib/cn";
import type { LobbyView } from "@/lib/game";
import type { Seat, TeamColor } from "@/lib/lobby";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
	roomCode: string;
	seat?: Seat;
	gameOver?: boolean;
	className?: string;
	labelClassName?: string;
}

export default function Leave({ roomCode, seat, gameOver = false, className, labelClassName }: Parameters) {
	const router = useRouter();
	const { t } = useLanguage();
	const g = t.game;
	const [leaving, setLeaving] = useState(false);
	const [warning, setWarning] = useState<string | null>(null);

	async function forfeitWarning(): Promise<string> {
		if (!seat || seat === "spectator" || gameOver) {
			return "";
		}
		const [team, role] = seat.split("-") as [TeamColor, "spymaster" | "operative"];
		if (role === "spymaster") {
			return g.leaveSpymaster;
		}
		const res = await fetch(`/api/rooms/${roomCode}/lobby`, { cache: "no-store" }).catch(() => null);
		const lobby: LobbyView | null = res?.ok ? await res.json().catch(() => null) : null;
		if (lobby?.status !== "playing") {
			return "";
		}
		const operatives = lobby.players.filter((p) => p.seat === seat).length;
		return operatives <= 1 ? g.leaveLastOperative.replace("{team}", t.waitingRoom[team]) : "";
	}

	async function askConfirmation() {
		setWarning(await forfeitWarning());
	}

	async function leave() {
		setLeaving(true);
		await fetch(`/api/rooms/${roomCode}/leave`, { method: "POST" }).catch(() => null);
		router.push("/");
	}

	return (
		<>
			<Button
				variant="secondary"
				className={cn("flex h-11 items-center gap-2 rounded-full border border-(--color-brand-red)/40 bg-white/60 px-5 py-0 font-agent text-sm text-(--color-brand-red) shadow-sm hover:border-(--color-brand-red) hover:bg-red-50", className)}
				disabled={leaving}
				title={g.leave}
				onClick={askConfirmation}
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
					<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
				</svg>
				<span className={labelClassName}>{g.leave}</span>
			</Button>
			{warning !== null && (
				<Modal
					title={g.leaveConfirm}
					subtitle={warning}
					content=""
					bContent={g.leave}
					cancelContent={t.waitingRoom.cancel}
					onConfirm={leave}
					onClose={() => setWarning(null)}
				/>
			)}
		</>
	);
}
