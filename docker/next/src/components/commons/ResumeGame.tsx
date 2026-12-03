"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Leave from "@/components/reusables/Leave";
import RoomCodeChip from "@/components/reusables/RoomCodeChip";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import type { Seat, TeamColor } from "@/lib/lobby";

type ActiveRoom = {
	code: string;
	status: "waiting" | "playing";
	seat: Seat;
};

const dotClass: Record<TeamColor, string> = {
	red: "bg-(--color-brand-red)",
	blue: "bg-(--color-brand-blue)",
};

const hiddenKey = (code: string) => `resume-hidden:${code}`;

// A player who closed the tab without pressing "Leave" gets back to their game from any page
export default function ResumeGame() {
	const pathname = usePathname();
	const { t } = useLanguage();
	const g = t.game;
	const wr = t.waitingRoom;
	const [room, setRoom] = useState<ActiveRoom | null>(null);
	const inRoom = pathname.startsWith("/room/");

	useEffect(() => {
		if (inRoom) {
			return;
		}
		let cancelled = false;
		fetch("/api/rooms/current", { cache: "no-store" })
			.then((res) => (res.ok ? res.json() : null))
			.catch(() => null)
			.then((data: ActiveRoom | null) => {
				if (!cancelled) {
					setRoom(data && !sessionStorage.getItem(hiddenKey(data.code)) ? data : null);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [pathname, inRoom]);

	if (inRoom || !room || room.seat === "spectator") {
		return null;
	}

	const team = room.seat.split("-")[0] as TeamColor;

	function hide() {
		if (room) {
			sessionStorage.setItem(hiddenKey(room.code), "1");
		}
		setRoom(null);
	}

	return (
		<aside
			role="status"
			className="fixed inset-x-0 bottom-3 z-50 mx-auto flex w-[min(40rem,calc(100vw-1rem))] items-center gap-2 rounded-2xl bg-amber-100 p-2 pl-4 text-amber-950 shadow-2xl ring-1 ring-amber-300 motion-safe:animate-rise sm:bottom-5 sm:gap-3"
		>
			<span aria-hidden className="relative flex size-2.5 shrink-0">
				<span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", dotClass[team])}/>
				<span className={cn("relative inline-flex size-2.5 rounded-full", dotClass[team])}/>
			</span>
			<p className="min-w-0 flex-1 text-left leading-tight">
				<span className="block truncate font-display text-lg tracking-widest uppercase sm:text-xl">
					{room.status === "playing" ? g.resumePlaying : g.resumeWaiting}
				</span>
				<span className="block truncate font-agent text-xs text-amber-900/60">{team === "red" ? wr.redTeam : wr.blueTeam}</span>
			</p>
			<RoomCodeChip code={room.code} className="max-sm:hidden"/>
			<Leave
				roomCode={room.code}
				seat={room.status === "playing" ? room.seat : undefined}
				onLeft={() => setRoom(null)}
				className="h-9 px-3"
				labelClassName="sr-only sm:not-sr-only"
			/>
			<Link
				href={`/room/${room.code}`}
				className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-amber-500 px-4 font-display text-lg tracking-widest text-white uppercase shadow-sm transition hover:bg-amber-600 active:scale-95"
			>
				{g.resume}
				<span aria-hidden>→</span>
			</Link>
			<button
				type="button"
				onClick={hide}
				aria-label={g.resumeHide}
				title={g.resumeHide}
				className="flex size-7 shrink-0 items-center justify-center rounded-full text-amber-900/50 transition hover:bg-amber-200 hover:text-amber-900"
			>
				✕
			</button>
		</aside>
	);
}
