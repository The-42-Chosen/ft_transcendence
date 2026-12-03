"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import TeamPanel from "@/components/reusables/TeamPanel";
import RoleSection from "@/components/reusables/RoleSection";
import RoomCode from "@/components/reusables/RoomCode";
import Button from "./Button";
import Leave from "./Leave";

import { cn } from "@/lib/cn";
import type { LobbyView } from "@/lib/game";
import {
  AI_PLAYER,
  TEAM_COLORS,
  teamStyles,
  type LobbyPlayer,
  type Seat,
  type TeamColor,
  type Teams,
} from "@/lib/lobby";

import { useLanguage } from "@/i18n/LanguageContext";

type Parameters = {
  roomCode: string;
  meId: string;
  initialLobby: LobbyView;
};

// WR Update players - POLL_INTERVAL: Check every 500ms
const POLL_INTERVAL = 500;

const toolButtonClass =
  "flex h-9 items-center gap-2 rounded-full bg-transparent px-4 font-agent text-sm text-amber-950 transition-colors hover:bg-amber-100 active:bg-amber-200";

const aiSegmentClass: Record<
  TeamColor,
  {
    on: string;
    off: string;
  }
> = {
  red: {
    on: "bg-(--color-brand-red) text-white shadow-sm hover:bg-(--color-brand-red-dark)",
    off: "text-(--color-brand-red) hover:bg-red-50",
  },
  blue: {
    on: "bg-(--color-brand-blue) text-white shadow-sm hover:bg-(--color-brand-blue-dark)",
    off: "text-(--color-brand-blue) hover:bg-blue-50",
  },
};

export default function WaitingRoom({
  roomCode,
  meId,
  initialLobby,
}: Parameters) {
  const router = useRouter();
  const { t } = useLanguage();
  const wr = t.waitingRoom;

  const [lobby, setLobby] =
    useState<LobbyView>(initialLobby);

  const [starting, setStarting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const me = lobby.players.find(
    (player) => player.id === meId
  );

  const seat: Seat =
    me?.seat ?? "spectator";

  const isHost =
    lobby.hostId === meId;

  const others = lobby.players.filter(
    (player) => player.id !== meId
  );

  const playersAt = (
    selectedSeat: Seat
  ): LobbyPlayer[] =>
    others
      .filter(
        (player) =>
          player.seat === selectedSeat
      )
      .map((player) => ({
        id: player.userId ?? undefined,
        name: player.name,
        avatarUrl: player.avatarUrl,
      }));

  const teams = Object.fromEntries(
    TEAM_COLORS.map((team) => [
      team,
      {
        spymasters: [
          ...(lobby.aiTeams.includes(team)
            ? [
                {
                  name: AI_PLAYER,
                },
              ]
            : []),

          ...playersAt(
            `${team}-spymaster`
          ),
        ],

        operatives: playersAt(
          `${team}-operative`
        ),
      },
    ])
  ) as Teams;

  const hasSpymaster = (
    team: TeamColor
  ) =>
    teams[team].spymasters.length > 0 ||
    seat === `${team}-spymaster`;

  function applyLobby(next: LobbyView) {
    setLobby((current) =>
      next.version >= current.version
        ? next
        : current
    );
  }

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // WR Update players - One request at a time
    const poll = async () => {
      if (busy) {
        return;
      }
      if (!document.hidden) {
        busy = true;
        const res = await fetch(
          `/api/rooms/${roomCode}/lobby`,
          {
            cache: "no-store",
          }
        ).catch(() => null);
        const next = res?.ok ? await res.json().catch(() => null) : null;
        busy = false;

        if (stopped) {
          return;
        }
        if (next) {
          applyLobby(next);
        } else if (res?.status === 404 || res?.status === 401) {
          router.replace("/");
          return;
        } else if (res?.status === 403) {
          router.replace("/play");
          return;
        }
      }
      timer = setTimeout(poll, POLL_INTERVAL);
    };

    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        void poll();
      }
    };

    timer = setTimeout(poll, POLL_INTERVAL);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [roomCode, router]);

  useEffect(() => {
    if (lobby.status === "playing") {
      router.push(
        `/room/${roomCode}/game`
      );
    }
  }, [
    lobby.status,
    roomCode,
    router,
  ]);

  async function send(
    action: string,
    body?: object
  ): Promise<boolean> {
    setError(null);

    const res = await fetch(
      `/api/rooms/${roomCode}/${action}`,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify(
          body ?? {}
        ),
      }
    ).catch(() => null);

    const data = res
      ? await res
          .json()
          .catch(() => null)
      : null;

    if (!res?.ok || !data) {
      setError(
        action === "start"
          ? wr.errorStart
          : wr.errorAction
      );

      return false;
    }

    applyLobby(data);

    return true;
  }

  function pickSeat(next: Seat) {
    void send("seat", {
      seat: next,
    });
  }

  function toggleAi(team: TeamColor) {
    const aiTeams =
      lobby.aiTeams.includes(team)
        ? lobby.aiTeams.filter(
            (currentTeam) =>
              currentTeam !== team
          )
        : [
            ...lobby.aiTeams,
            team,
          ];

    void send("ai", {
      aiTeams,
    });
  }

  function shuffleSeats() {
    void send("shuffle");
  }

  async function startGame() {
    setStarting(true);

    if (!(await send("start"))) {
      setStarting(false);
    }
  }

  return (
    <section className="page-wide my-4 rounded-2xl bg-amber-100 p-6 shadow-xl md:my-3 md:flex md:min-h-0 md:flex-1 md:flex-col md:p-5">
      <div className="md:mb-4 md:flex md:shrink-0 md:items-center md:justify-between md:gap-4">
        <h2 className="mb-4 font-display text-5xl tracking-wide text-black md:mb-0 md:text-left md:text-4xl">
          {wr.title}
        </h2>

        <RoomCode code={roomCode} />
      </div>

      <article className="grid grid-cols-1 gap-4 md:min-h-0 md:flex-1 md:grid-cols-2 md:overflow-y-auto lg:grid-cols-[1fr_1fr_minmax(0,15rem)]">
        <TeamPanel
          team="red"
          roster={teams.red}
          seat={seat}
          playerId={me?.userId ?? undefined}
          playerName={me?.name}
          playerAvatarUrl={me?.avatarUrl}
          onJoin={pickSeat}
        />

        <TeamPanel
          team="blue"
          roster={teams.blue}
          seat={seat}
          playerId={me?.userId ?? undefined}
          playerName={me?.name}
          playerAvatarUrl={me?.avatarUrl}
          onJoin={pickSeat}
        />

        <aside
          className={cn(
            "rounded-2xl border-2 p-4 text-left md:col-span-2 lg:col-span-1",
            teamStyles.spectator.panel
          )}
        >
          <RoleSection
            title={wr.spectators}
            team="spectator"
            players={playersAt(
              "spectator"
            )}
            isYou={
              seat === "spectator"
            }
            playerId={
              me?.userId ?? undefined
            }
            playerName={me?.name}
            playerAvatarUrl={
              me?.avatarUrl
            }
            onJoin={() =>
              pickSeat("spectator")
            }
          />
        </aside>
      </article>

      <footer className="mt-8 border-t border-amber-300/60 pt-6 md:mt-4 md:shrink-0 md:pt-4">
        <div className="flex flex-col items-center gap-4 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4 lg:gap-6">
          <Leave
            roomCode={roomCode}
            className="order-3 md:order-none md:justify-self-start"
          />

          {isHost ? (
            <div
              role="toolbar"
              className="flex h-11 items-center gap-1 rounded-full bg-white/70 p-1 shadow-sm ring-1 ring-amber-300/70"
            >
              <button
                type="button"
                className={toolButtonClass}
                onClick={shuffleSeats}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
                </svg>

                <span className="sr-only sm:not-sr-only">
                  {wr.shuffle}
                </span>
              </button>

              <span
                aria-hidden="true"
                className="mx-1 h-5 w-px bg-amber-300"
              />

              <span className="hidden px-2 font-agent text-xs uppercase tracking-widest text-amber-900/60 lg:inline">
                {AI_PLAYER}
              </span>

              {TEAM_COLORS.map(
                (team) => {
                  const active =
                    lobby.aiTeams.includes(
                      team
                    );

                  const label = (
                    active
                      ? wr.removeAi
                      : wr.addAiTo +
                        " {team}"
                  )
                    .replace(
                      "{name}",
                      AI_PLAYER
                    )
                    .replace(
                      "{team}",
                      team === "red"
                        ? wr.redAdj
                        : wr.blueAdj
                    );

                  return (
                    <button
                      key={team}
                      type="button"
                      aria-pressed={
                        active
                      }
                      aria-label={
                        label
                      }
                      title={label}
                      disabled={
                        !active &&
                        hasSpymaster(
                          team
                        )
                      }
                      onClick={() =>
                        toggleAi(
                          team
                        )
                      }
                      className={cn(
                        "h-9 w-20 rounded-full font-display text-base tracking-widest capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent",
                        active
                          ? aiSegmentClass[
                              team
                            ].on
                          : aiSegmentClass[
                              team
                            ].off
                      )}
                    >
                      {wr[team]}
                    </button>
                  );
                }
              )}
            </div>
          ) : (
            <p className="flex h-11 items-center font-agent text-sm text-amber-900/60">
              {seat !==
              "spectator"
                ? wr.waitingMaster
                : wr.pickWhileReady}
            </p>
          )}

          {isHost ? (
            <Button
              variant="action"
              className="order-2 h-11 px-8 py-0 text-xl md:order-none md:justify-self-end"
              disabled={
                !lobby.canStart ||
                starting
              }
              onClick={startGame}
            >
              {wr.play}
            </Button>
          ) : (
            <span
              aria-hidden="true"
              className="hidden md:block"
            />
          )}
        </div>

        <p
          role={
            error
              ? "alert"
              : undefined
          }
          className={cn(
            "mt-3 min-h-4 text-center font-agent text-xs",
            error
              ? "text-(--color-brand-red)"
              : "text-black/45"
          )}
        >
          {error ??
            (isHost &&
            !lobby.canStart
              ? wr.needRoles
              : "")}
        </p>
      </footer>
    </section>
  );
}
