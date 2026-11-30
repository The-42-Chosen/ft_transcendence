"use client";

import PlayerSlot from "@/components/reusables/PlayerSlot";
import JoinSlot from "@/components/reusables/JoinSlot";
import { cn } from "@/lib/cn";
import {
  teamStyles,
  type Side,
  type LobbyPlayer,
} from "@/lib/lobby";
import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
  title: string;
  team: Side;
  players: LobbyPlayer[];
  isYou?: boolean;
  playerId?: number;
  playerName?: string | null;
  playerAvatarUrl?: string | null;
  max?: number;
  onJoin?: () => void;
};

export default function RoleSection({
  title,
  team,
  players,
  isYou = false,
  playerId,
  playerName,
  playerAvatarUrl,
  max = Infinity,
  onJoin,
}: Parameters) {
  const full = players.length >= max;
  const { t } = useLanguage();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h4
          className={cn(
            "font-agent text-sm uppercase tracking-widest",
            teamStyles[team].label
          )}
        >
          {title}
        </h4>

        <span className="text-xs font-semibold text-black/40">
          {players.length + (isYou ? 1 : 0)}
        </span>
      </div>

      <ul className="flex flex-wrap gap-4">
        {players.map((player, index) => (
          <PlayerSlot
            key={`${player.name}-${player.id ?? index}`}
            userId={player.id}
            name={player.name}
            avatarUrl={player.avatarUrl}
          />
        ))}

        {isYou && (
          <PlayerSlot
            userId={playerId}
            name={playerName || t.waitingRoom.you}
            avatarUrl={playerAvatarUrl}
            isYou
          />
        )}

        {onJoin && !isYou && !full && (
          <JoinSlot
            team={team}
            onJoin={onJoin}
          />
        )}
      </ul>
    </div>
  );
}
