"use client";

import BoardTeam from "@/components/reusables/BoardTeam";
import RoleSection from "@/components/reusables/RoleSection";
import { cn } from "@/lib/cn";
import {
  MAX_SPYMASTERS,
  teamStyles,
  type Seat,
  type TeamColor,
  type TeamRoster,
} from "@/lib/lobby";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
  team: TeamColor;
  roster: TeamRoster;
  seat: Seat | null;
  playerId?: number;
  playerName?: string | null;
  playerAvatarUrl?: string | null;
  onJoin?: (seat: Seat) => void;
};

export default function TeamPanel({
  team,
  roster,
  seat,
  playerId,
  playerName,
  playerAvatarUrl,
  onJoin,
}: Parameters) {
  const { t } = useLanguage();
  const wr = t.waitingRoom;

  const spymasterSeat = (team + "-spymaster") as Seat;
  const operativeSeat = (team + "-operative") as Seat;

  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-2xl border-2 p-4",
        teamStyles[team].panel
      )}
    >
      <BoardTeam
        display="lobby"
        team={team}
      />

      <RoleSection
        title={wr.spymasters}
        team={team}
        players={roster.spymasters}
        isYou={seat === spymasterSeat}
        playerId={playerId}
        playerName={playerName}
        playerAvatarUrl={playerAvatarUrl}
        max={MAX_SPYMASTERS}
        onJoin={
          onJoin
            ? () => onJoin(spymasterSeat)
            : undefined
        }
      />

      <div className="h-px bg-black/10" />

      <RoleSection
        title={wr.operatives}
        team={team}
        players={roster.operatives}
        isYou={seat === operativeSeat}
        playerId={playerId}
        playerName={playerName}
        playerAvatarUrl={playerAvatarUrl}
        onJoin={
          onJoin
            ? () => onJoin(operativeSeat)
            : undefined
        }
      />
    </div>
  );
}
