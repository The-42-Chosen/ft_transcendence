import { NextResponse } from "next/server";
import { getPlayer } from "@/lib/player";
import { signRealtimeToken } from "@/lib/realtimeToken";
import { getRoom } from "@/lib/rooms";


export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const room = getRoom(code);

  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  if (room.status !== "playing") {
    return NextResponse.json({ error: "Game not started" }, { status: 409 });
  }

  const player = await getPlayer();
  const member = player && room.players.has(player.id) ? player : null;
  const playerId = member?.id ?? null;
  const token = signRealtimeToken({
    code: room.code,
    playerId,
    name: member?.name ?? null,
    seat: room.seatOf(playerId),
  });

  return NextResponse.json({ token, playerId }, { headers: { "Cache-Control": "no-store" } });
}
