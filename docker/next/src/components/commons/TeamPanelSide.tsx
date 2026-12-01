"use client";

import { useRef } from "react";
import Image from "next/image";

import Avatar, {
  getAvatarColor,
} from "@/app/components/User/Avatar";
import TeamPanelBoard, {
  type TeamMember,
} from "@/components/reusables/TeamPanelBoard";
import { useClue } from "@/components/reusables/ClueContext";

import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import type { LobbyView } from "@/lib/game";
import {
  AI_PLAYER,
  TEAM_COLORS,
  type TeamColor,
} from "@/lib/lobby";

type Parameters = {
  className?: string;
};

type SideMember = TeamMember & {
  userId?: number | null;
};

function aiMember(team: TeamColor): SideMember {
  return {
    id: `ai-${team}`,
    name: AI_PLAYER,
    avatarUrl: "/assets/images/agent_fmotte.png",
    userId: null,
  };
}

function rosterOf(
  team: TeamColor,
  players: LobbyView["players"],
  aiTeams: TeamColor[]
) {
  const at = (seat: string): SideMember[] =>
    players
      .filter((player) => player.seat === seat)
      .map(
        ({
          id,
          userId,
          name,
          avatarUrl,
        }) => ({
          id,
          userId,
          name,
          avatarUrl,
        })
      );

  return {
    spymasters: aiTeams.includes(team)
      ? [aiMember(team)]
      : at(`${team}-spymaster`),

    operatives: at(`${team}-operative`),
  };
}

export default function TeamPanelSide({ className }: Parameters) {

  const { players, aiTeams } = useClue().lobby;
  const { t } = useLanguage();
  const g = t.game;

  const sheet =
    useRef<HTMLDialogElement>(null);

  const rosters = TEAM_COLORS.map(
    (team) => ({
      team,
      ...rosterOf(
        team,
        players,
        aiTeams
      ),
    })
  );

  const members = rosters.flatMap(
    (roster) => [
      ...roster.spymasters,
      ...roster.operatives,
    ]
  );

  const teams = rosters.map(
    ({
      team,
      spymasters,
      operatives,
    }) => (
      <TeamPanelBoard
        key={team}
        team={team}
        spymasters={spymasters}
        operatives={operatives}
      />
    )
  );

  return (
    <>
      <aside
        className={cn(
          "hidden flex-col gap-4 rounded-2xl bg-amber-100 p-6 text-left xl:flex",
          className
        )}
      >
        <h2 className="font-display text-3xl tracking-widest uppercase text-amber-900">
          {g.teams}
        </h2>

        {teams}
      </aside>

      <button
        type="button"
        onClick={() =>
          sheet.current?.showModal()
        }
        aria-haspopup="dialog"
        aria-label={g.showTeams}
        className="flex items-center gap-3 rounded-full bg-amber-100 py-2 pr-5 pl-2 text-left shadow-md transition active:scale-[0.98] xl:hidden"
      >
        <span className="flex -space-x-2">
          {members
            .slice(0, 4)
            .map((member) => (
              <span
                key={member.id}
                className="rounded-full ring-2 ring-amber-100"
              >
                {member.name === AI_PLAYER ? (
                  <Image
                    src="/assets/images/agent_fmotte.png"
                    alt="Agent Fmotte avatar"
                    width={28}
                    height={28}
                    className="size-7 rounded-full object-cover"
                  />
                ) : member.userId ? (
                  <Avatar
                    userId={member.userId}
                    username={member.name}
                    avatarUrl={member.avatarUrl}
                    size={28}
                  />
                ) : (
                  <div
                    className={`flex size-7 items-center justify-center rounded-full text-[10px] font-semibold text-white ${getAvatarColor(member.name)}`}
                  >
                    {member.name
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}
              </span>
            ))}
        </span>

        <span className="flex-1 font-display text-xl tracking-widest uppercase text-amber-900">
          {g.teams}
        </span>

        <span className="text-sm text-amber-900/70">
          {g.playersCount.replace(
            "{count}",
            String(members.length)
          )}
        </span>

        <span
          aria-hidden
          className="text-amber-900/70"
        >
          ▴
        </span>
      </button>

      <dialog
        ref={sheet}
        aria-label={g.teams}
        onClick={(event) =>
          event.target ===
            event.currentTarget &&
          sheet.current?.close()
        }
        className="mx-auto mt-auto mb-0 h-[80dvh] w-full max-w-xl flex-col gap-4 rounded-t-3xl bg-amber-100 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-left shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm open:flex xl:hidden"
      >
        <div
          aria-hidden
          className="mx-auto -mt-3 h-1.5 w-12 shrink-0 rounded-full bg-amber-900/20"
        />

        <div className="flex shrink-0 items-center justify-between">
          <h2 className="font-display text-3xl tracking-widest uppercase text-amber-900">
            {g.teams}
          </h2>

          <form method="dialog">
            <button className="rounded-full bg-amber-500 px-4 py-1.5 font-semibold text-white transition hover:bg-amber-600 active:bg-amber-700">
              {g.close}
            </button>
          </form>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4">
          {teams}
        </div>
      </dialog>
    </>
  );
}