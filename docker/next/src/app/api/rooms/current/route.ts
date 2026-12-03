import { NextResponse } from "next/server";
import { getPlayer } from "@/lib/player";
import { findActiveRoom } from "@/lib/rooms";

// RESUMEGAME Check is the player who join the website (GET) has a pending game
export async function GET() {
  const player = await getPlayer();
  const room = player ? findActiveRoom(player.id) : null;
  const body = room && player ? { code: room.code, status: room.status, seat: room.seatOf(player.id) } : null;
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
