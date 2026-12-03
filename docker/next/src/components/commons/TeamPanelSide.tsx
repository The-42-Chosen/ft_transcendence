"use client";

import { useRef } from "react";
import Image from "next/image";
import Avatar, { getAvatarColor } from "@/app/components/User/Avatar";
import TeamPanelBoard, { type TeamMember } from "@/components/reusables/TeamPanelBoard";
import { useClue } from "@/components/reusables/ClueContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import type { LobbyView } from "@/lib/game";
import { AI_PLAYER, TEAM_COLORS, type TeamColor } from "@/lib/lobby";
import { usePlayerName } from "@/lib/usePlayerName";

type Parameters = {
	className?: string;
	buttonClassName?: string;
};

type SideMember = TeamMember & {
	userId?: number | null;
};

const stripClass: Record<TeamColor | "spectator", string> = {
	red: "bg-(--color-brand-red) text-white",
	blue: "bg-(--color-brand-blue) text-white",
	spectator: "bg-amber-200 text-amber-950",
};

function aiMember(team: TeamColor): SideMember {
	return { id: `ai-${team}`, name: AI_PLAYER, avatarUrl: "/assets/images/agent_fmotte.png", userId: null };
}

function rosterOf(team: TeamColor, players: LobbyView["players"], aiTeams: TeamColor[]) {
	const at = (seat: string): SideMember[] =>
		players.filter((p) => p.seat === seat).map(({ id, userId, name, avatarUrl }) => ({ id, userId, name, avatarUrl }));
	return {
		spymasters: aiTeams.includes(team) ? [aiMember(team)] : at(`${team}-spymaster`),
		operatives: at(`${team}-operative`),
	};
}

export function MemberAvatar({ member, size = 28 }: { member: SideMember; size?: number }) {
	const { t } = useLanguage();
	const box = { width: size, height: size };
	if (member.name === AI_PLAYER) {
		return (
			<Image
				src="/assets/images/agent_fmotte.png"
				alt={t.game.aiAvatarAlt}
				width={size}
				height={size}
				style={box}
				className="rounded-full object-cover"
			/>
		);
	}
	if (member.userId) {
		return <Avatar userId={member.userId} username={member.name} avatarUrl={member.avatarUrl} size={size} />;
	}
	return (
		<div
			style={{ ...box, fontSize: size * 0.36 }}
			className={`flex items-center justify-center rounded-full font-semibold text-white ${getAvatarColor(member.name)}`}
		>
			{member.name.slice(0, 2).toUpperCase()}
		</div>
	);
}

export default function TeamPanelSide({ className, buttonClassName }: Parameters) {
	const { players, aiTeams } = useClue().lobby;
	const { t } = useLanguage();
	const g = t.game;
	const wr = t.waitingRoom;
	const { seat } = useClue();
	const playerName = usePlayerName();
	const myTeam = seat === "spectator" ? "spectator" : (seat.split("-")[0] as TeamColor);
	const teamLabel: Record<TeamColor | "spectator", string> = {
		red: wr.redTeam,
		blue: wr.blueTeam,
		spectator: wr.spectator,
	};
	const sheet = useRef<HTMLDialogElement>(null);

	const rosters = TEAM_COLORS.map((team) => ({ team, ...rosterOf(team, players, aiTeams) }));
	const members = rosters.flatMap((r) => [...r.spymasters, ...r.operatives]);
	const teams = rosters.map(({ team, spymasters, operatives }) => (
		<TeamPanelBoard key={team} team={team} spymasters={spymasters} operatives={operatives} />
	));

	return (
		<>
			<aside className={cn("hidden flex-col gap-4 rounded-2xl bg-amber-100 p-6 text-left xl:flex", className)}>
				<h2 className="font-display text-3xl tracking-widest uppercase text-amber-900">{g.teams}</h2>
				{teams}
			</aside>

			<button
				type="button"
				onClick={() => sheet.current?.showModal()}
				aria-haspopup="dialog"
				aria-label={g.showTeams}
				className={cn("flex h-11 shrink-0 items-center gap-2 rounded-full py-1 pr-4 pl-1 text-left shadow-md transition active:scale-[0.98] xl:hidden", stripClass[myTeam], buttonClassName)}
			>
				<span className="flex shrink-0 -space-x-2">
					{members.slice(0, 4).map((member) => (
						<span key={member.id} className="rounded-full ring-2 ring-white/80">
							<MemberAvatar member={member} />
						</span>
					))}
				</span>
				<span className="min-w-0 flex-1 truncate font-display text-lg tracking-widest uppercase">
					{playerName && <>{playerName} <span aria-hidden className="opacity-60">·</span> </>}
					{teamLabel[myTeam]}
				</span>
				<span className="shrink-0 font-agent text-xs opacity-80">{g.playersCount.replace("{count}", String(members.length))}</span>
				<span aria-hidden className="shrink-0 opacity-80">▴</span>
			</button>

			<dialog
				ref={sheet}
				aria-label={g.teams}
				onClick={(event) => event.target === event.currentTarget && sheet.current?.close()}
				className="mx-auto mt-auto mb-0 h-[80dvh] w-full max-w-xl flex-col gap-4 rounded-t-3xl bg-amber-100 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-left shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm open:flex xl:hidden"
			>
				<div aria-hidden className="mx-auto -mt-3 h-1.5 w-12 shrink-0 rounded-full bg-amber-900/20" />
				<div className="flex shrink-0 items-center justify-between">
					<h2 className="font-display text-3xl tracking-widest uppercase text-amber-900">{g.teams}</h2>
					<form method="dialog">
						<button className="rounded-full bg-amber-500 px-4 py-1.5 font-semibold text-white transition hover:bg-amber-600 active:bg-amber-700">
							{g.close}
						</button>
					</form>
				</div>
				<div className="flex min-h-0 flex-1 flex-col gap-4">{teams}</div>
			</dialog>
		</>
	);
}
