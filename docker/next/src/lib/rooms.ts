import { NextResponse } from "next/server";
import { Game, GameError, audienceOf } from "@/lib/game";
import { generateRoomCode, type Language, type Seat } from "@/lib/lobby";
import { log } from "@/lib/log";
// TODO: Stats disabled for now, uncomment to send them again
// import { sendStats } from "@/lib/stats";
import { PlayerError, getPlayer, requirePlayer, type SessionPlayer } from "@/lib/player";

const store = globalThis as unknown as { rooms?: Map<string, Game> };
const rooms = (store.rooms ??= new Map<string, Game>());

const REALTIME_URL = process.env.REALTIME_INTERNAL_URL ?? "http://realtime:3001";

const MAX_ROOMS = 300;
const MINUTE = 60 * 1000;
const WAITING_TTL = 15 * MINUTE;
const PLAYING_TTL = 60 * MINUTE;
const OVER_TTL = 30 * MINUTE;

function roomTtl(room: Game): number {
	if (room.status === "waiting") {
		return WAITING_TTL;
	}
	return room.isOver() ? OVER_TTL : PLAYING_TTL;
}

function purgeRooms() {
	const now = Date.now();
	for (const [code, room] of rooms) {
		if (now - room.lastActivity > roomTtl(room)) {
			rooms.delete(code);
			log.info({ service: "game", msg: "room expired", room_code: code, status: room.status });
		}
	}
}

export function createRoom(language: Language, host: SessionPlayer): Game {
	purgeRooms();
	if (rooms.size >= MAX_ROOMS) {
		log.warn({ service: "game", msg: "room creation refused", reason: "too_many_rooms", rooms: rooms.size, player_id: host.id });
		throw new GameError("Too many rooms, try again later", 503);
	}
	let code = generateRoomCode();
	while (rooms.has(code)) {
		code = generateRoomCode();
	}
	const room = new Game(code, language);
	room.join(host);
	rooms.set(code, room);
	log.info({ service: "game", msg: "room created", room_code: code, language, player_id: host.id });
	return room;
}

// RESUMEGAME Check is there is an active room and save the room
export function findActiveRoom(playerId: string): Game | null {
	const now = Date.now();
	let found: Game | null = null;
	for (const room of rooms.values()) {
		const active = room.status === "waiting" || (room.status === "playing" && !room.isOver());
		if (!active || now - room.lastActivity > roomTtl(room) || room.seatOf(playerId) === "spectator") {
			continue;
		}
		if (!found || room.lastActivity > found.lastActivity) {
			found = room;
		}
	}
	return found;
}

export function getRoom(code: string): Game | null {
	const room = rooms.get(code.trim().toUpperCase()) ?? null;
	if (room) {
		room.lastActivity = Date.now();
	}
	return room;
}

export async function startRoom(room: Game) {
	room.start();
	log.info({ service: "game", msg: "game started", room_code: room.code, language: room.language, ai_teams: room.aiTeams, turn: room.turn, players: room.players.size });
	await publish(room);
}

export async function currentSeat(room: Game): Promise<Seat> {
	return room.seatOf((await getPlayer())?.id);
}

type LobbyAction = (room: Game, player: SessionPlayer) => void | Promise<void>;

export async function lobbyRoute(
	code: string,
	action: LobbyAction,
	{ hostOnly = false } = {}
) {
	const room = getRoom(code);

	if (!room) {
		return NextResponse.json(
			{ error: "Room not found" },
			{ status: 404 }
		);
	}

	try {
		const player = await requirePlayer();

		if (!room.players.has(player.id)) {
			throw new GameError(
				"Not in this room",
				403
			);
		}
		room.join(player);

		if (
			hostOnly &&
			!room.isHost(player.id)
		) {
			throw new GameError(
				"Only the host can do this",
				403
			);
		}

		await action(room, player);

		// TODO: Send the lobby through the realtime service instead of polling
		return NextResponse.json(
			room.lobbyView()
		);
	} catch (error) {
		if (
			error instanceof GameError ||
			error instanceof PlayerError
		) {
			log.info({
				service: "game",
				msg: "lobby action refused",
				room_code: room.code,
				reason: error.message,
				status: error.status,
			});

			return NextResponse.json(
				{ error: error.message },
				{ status: error.status }
			);
		}

		throw error;
	}
}

// During the game, everybody must see the player leave (and the forfeit if a spymaster left)
export async function leaveRoom(room: Game, playerId: string) {
	// const wasOver = room.isOver();
	const member = room.players.get(playerId);
	room.leave(playerId);
	log.info({ service: "game", msg: "player left", room_code: room.code, player_id: playerId, status: room.status, forfeit: room.forfeit });
	if (room.status !== "playing") {
		return;
	}
	await publish(room);
	
	// Only this button announces a departure in the chat: a reload or a lost connection must not
	await publishLobby(room, {
		left: member && member.seat !== "spectator" ? { playerId, name: member.player.name, seat: member.seat } : undefined,
	});
	// SEND STATS TO NETWORK FOR STATS DESACTIVATED
	// if (!wasOver && room.isOver()) {
	// 	void sendStats(room);
	// }
}

// New name or avatar for every room the player is in, the players of a running game see it right away
// (the waiting room gets it through its polling). announceRename: the chat tells it (accounts only)
export async function updatePlayerInRooms(playerId: string, changes: Pick<SessionPlayer, "name" | "avatarUrl">, { announceRename = false } = {}) {
	for (const room of rooms.values()) {
		const previous = room.updatePlayer(playerId, changes);
		if (!previous || room.status !== "playing") {
			continue;
		}
		log.info({ service: "game", msg: "player updated", room_code: room.code, player_id: playerId });
		const seat = room.seatOf(playerId);
		const renamed = announceRename && previous.name !== changes.name && seat !== "spectator"
			? { playerId, name: changes.name, oldName: previous.name, seat }
			: undefined;
		await publishLobby(room, { renamed });
	}
}

type LeftPlayer = { playerId: string; name: string; seat: Seat };
type RenamedPlayer = LeftPlayer & { oldName: string };

// Rosters only: unlike publish(), never asks the AI for a clue.
// left / renamed: the chat also announces the departure / the new name
export async function publishLobby(room: Game, { left, renamed }: { left?: LeftPlayer; renamed?: RenamedPlayer } = {}) {
	try {
		const response = await fetch(`${REALTIME_URL}/lobby`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ code: room.code, lobby: room.lobbyView(), left, renamed }),
			signal: AbortSignal.timeout(2000),
		});
		if (!response.ok) {
			console.error("Lobby broadcast failed:", response.status);
		}
	} catch (error) {
		console.error("Lobby broadcast error:", error);
	}
}

export function publicRoom({ code, language, status }: Game) {
	return { code, language, status };
}

export async function publish(room: Game) {
	const body = { code: room.code, views: { spymaster: room.viewFor("spymaster"), agent: room.viewFor("agent"), ai: room.aiBoard()} };

	try {
		const response = await fetch(`${REALTIME_URL}/broadcast`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
			// The realtime service waits for the AI before answering
			signal: AbortSignal.timeout(2000),
		});

		if (!response.ok) {
			console.error("Broadcast failed:", response.status);
			return;
		}

		// If the AI played, the realtime service sends back the views with its clue:
		// save it in the Game, or the next viewFor() / publish() would lose it.
		const answer = await response.json();
		const aiClue = answer?.views?.spymaster?.clue;
		if (aiClue && !room.clue) {
			room.giveClue(`${room.turn}-spymaster` as Seat, String(aiClue.word), Number(aiClue.count));
		}
	} catch (error) {
		console.error("Broadcast error:", error);
	}
}

export async function playMove(room: Game, seat: Seat, move: () => object) {
	try {
		// const wasOver = room.isOver();
		const result = move();
		await publish(room);
		// SEND STATS TO NETWORK FOR STATS DESACTIVATED
		// if (!wasOver && room.isOver()) {
		// 	void sendStats(room);
		// }
		return NextResponse.json({ ...result, state: room.viewFor(audienceOf(seat)) });
	} catch (error) {
		if (error instanceof GameError) {
			log.info({ service: "game", msg: "move refused", room_code: room.code, seat, reason: error.message, status: error.status });
			return NextResponse.json({ error: error.message }, { status: error.status });
		}
		log.error({ service: "game", msg: "move failed", error: String(error), room_code: room.code, seat });
		throw error;
	}
}
