"use client";

import Image from "next/image";

import { useClue } from "@/components/reusables/ClueContext";
import Avatar, {
  getAvatarColor,
} from "@/app/components/User/Avatar";

import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";

import {
  AI_PLAYER,
  teamStyles,
  type TeamColor,
} from "@/lib/lobby";

export type TeamMember = {
  id: string;
  userId?: number | null;
  name: string;
  avatarUrl: string | null;
};

type Parameters = {
  team: TeamColor;
  spymasters: TeamMember[];
  operatives: TeamMember[];
};

const remainingClasses: Record<TeamColor, string> = {
  red: "bg-(--color-brand-red)",
  blue: "bg-(--color-brand-blue)",
};

function PlayerChip({
  member: {
    userId,
    name,
    avatarUrl,
  },
  team,
}: {
  member: TeamMember;
  team: TeamColor;
}) {
  const { t } = useLanguage();
  const isAi = name === AI_PLAYER;

  return (
    <li className="flex w-fit max-w-full items-center gap-2 rounded-full border border-amber-200 bg-white py-1 pr-3 pl-1 shadow-sm">
      {isAi ? (
        <Image
          src="/assets/images/agent_fmotte.png"
          alt={t.game.aiAvatarAlt}
          width={32}
          height={32}
          className="size-8 shrink-0 rounded-full object-cover"
        />
      ) : userId ? (
        <Avatar
          userId={userId}
          username={name}
          avatarUrl={avatarUrl}
          size={32}
        />
      ) : (
		<div
		  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${getAvatarColor(name)}`}
		>
		  {name.slice(0, 2).toUpperCase()}
		</div>
      )}

      <span
        className={cn(
          "truncate font-agent text-sm",
          teamStyles[team].label
        )}
        title={name}
      >
        {name}
      </span>
    </li>
  );
}

export default function TeamPanelBoard({
  team,
  spymasters,
  operatives,
}: Parameters) {
  const { t } = useLanguage();
  const { remaining } = useClue();

  const wr = t.waitingRoom;

  const label =
    "mb-1.5 text-xs font-semibold uppercase tracking-widest text-amber-900/70";

  return (
    <section className="flex min-h-48 max-h-96 flex-1 basis-0 flex-col rounded-xl bg-amber-50 p-4 text-sm">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
        <h3
          className={cn(
            "font-display text-xl tracking-widest uppercase",
            teamStyles[team].label
          )}
        >
          {team === "red" ? wr.redTeam : wr.blueTeam}
        </h3>

        {/* Words left to find for this team */}
        <span
          aria-live="polite"
          aria-label={t.game.wordsLeftAria
            .replace(
              "{count}",
              String(remaining[team])
            )
            .replace(
              "{team}",
              team === "red" ? wr.redAdj : wr.blueAdj
            )}
          title={t.game.wordsLeft}
          className={cn(
            "flex h-8 min-w-8 items-center justify-center rounded-full px-2.5 text-lg font-bold text-white shadow-sm",
            remainingClasses[team]
          )}
        >
          {remaining[team]}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <p className={label}>
          {wr.spymasters}
        </p>

        <ul className="mb-3 flex flex-col gap-1.5">
          {spymasters.length > 0 ? (
            spymasters.map((member) => (
              <PlayerChip
                key={member.id}
                member={member}
                team={team}
              />
            ))
          ) : (
            <li className="text-amber-900/50">
              —
            </li>
          )}
        </ul>

        <p className={label}>
          {wr.operatives}
        </p>

        <ul className="flex flex-col gap-1.5">
          {operatives.map((member) => (
            <PlayerChip
              key={member.id}
              member={member}
              team={team}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
