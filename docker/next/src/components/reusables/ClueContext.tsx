"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Socket } from "socket.io-client";
import type { CardColor } from "@/lib/words";
import type { GameView, LobbyView } from "@/lib/game";
import type { Seat } from "@/lib/lobby";
import { useGame } from "@/lib/useGame";

export type Clue = {
  word: string;
  count: number;
};

export type TeamTurn = "red" | "blue";

export type Picks = Record<number, string[]>;

export type Remaining = Record<TeamTurn, number>;

export type MoveResult = {
  error?: string;
  color?: CardColor;
  gameOver?: boolean;
};

type ClueContextValue = {
  seat: Seat;
  clue: Clue | null;
  turn: TeamTurn;
  remaining: Remaining;
  cards: (CardColor | null)[];
  found: boolean[];
  lastFound: number | null;
  revealed: CardColor[] | null;
  winner: TeamTurn | null;
  forfeit: TeamTurn | null;
  connected: boolean;
  socket: Socket | null;
  playerId: string | null;
  lobby: LobbyView;
  picks: Picks;
  pick: (index: number, on: boolean) => void;
  giveClue: (word: string, count: number) => Promise<MoveResult>;
  guess: (word: string) => Promise<MoveResult>;
  endTurn: () => Promise<MoveResult>;
};

type ClueProviderProps = {
  children: ReactNode;
  roomCode: string;
  seat: Seat;
  initialState: GameView;
  initialLobby: LobbyView;
};

const ClueContext = createContext<ClueContextValue | null>(null);

export function ClueProvider({ children, roomCode, seat, initialState, initialLobby }: ClueProviderProps) {
  const { state, applyState, connected, socket, playerId } = useGame(roomCode, seat, initialState);
  const [lobby, setLobby] = useState(initialLobby);
  const [picks, setPicks] = useState<Picks>({});

  // PICKS UseEffect when a user pick a word and connection with sockets
  useEffect(() => {
    if (!socket) {
      return;
    }
    const load = () => socket.emit("picks:get", setPicks);
    socket.on("picks", setPicks);
    socket.on("connect", load);
    if (socket.connected) {
      load();
    }
    return () => {
      socket.off("picks", setPicks);
      socket.off("connect", load);
    };
  }, [socket]);

  // Rosters: a player leaves or renames during the game
  useEffect(() => {
    if (!socket) {
      return;
    }
    const applyLobby = (next: LobbyView) => setLobby((current) => (next.version >= current.version ? next : current));
    
    // Changes missed while disconnected (only the players of the room may read it, spectators keep the last one)
    const reload = async () => {
      if (!playerId) {
        return;
      }
      const res = await fetch(`/api/rooms/${roomCode}/lobby`, { cache: "no-store" }).catch(() => null);
      if (res?.ok) {
        applyLobby(await res.json());
      }
    };
    socket.on("lobby", applyLobby);
    socket.on("connect", reload);
    if (socket.connected) {
      reload();
    }
    return () => {
      socket.off("lobby", applyLobby);
      socket.off("connect", reload);
    };
  }, [socket, roomCode, playerId]);

  async function play(move: string, body: object = {}): Promise<MoveResult> {
    const res = await fetch(`/api/rooms/${roomCode}/${move}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    if (data?.state) {
      applyState(data.state);
    }
    return data ?? { error: "Server unreachable" };
  }

  const value: ClueContextValue = {
    seat,
    clue: state.clue,
    turn: state.turn,
    remaining: state.remaining,
    cards: state.cards,
    found: state.found,
    lastFound: state.lastFound,
    revealed: state.gameOver ? (state.cards as CardColor[]) : null,
    winner: state.winner,
    forfeit: state.forfeit,
    connected,
    socket,
    playerId,
    lobby,
    picks,
    pick: (index, on) => {
      if (!playerId) {
        return;
      }
      setPicks((current) => {
        const ids = (current[index] ?? []).filter((id) => id !== playerId);
        return { ...current, [index]: on ? [...ids, playerId] : ids };
      });
      socket?.emit("pick", { index, on });
    },
    giveClue: (word, count) => play("clue", { word, count }),
    guess: (word) => play("guess", { word }),
    endTurn: () => play("end-turn"),
  };

  return <ClueContext value={value}>{children}</ClueContext>;
}

export function useClue() {
  const context = useContext(ClueContext);
  if (!context) {
    throw new Error("useClue must be used inside a ClueProvider");
  }
  return context;
}
