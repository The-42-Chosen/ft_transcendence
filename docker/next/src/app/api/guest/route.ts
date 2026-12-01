import { NextResponse } from "next/server";
import { cleanGuestName, setGuest } from "@/lib/player";
import { updatePlayerInRooms } from "@/lib/rooms";

export async function POST(request: Request) {
	const body = await request.json().catch(() => null);
	const name = cleanGuestName(body?.name);

	if (!name) {
		return NextResponse.json({ error: "Invalid name" }, { status: 400 });
	}
	const guest = await setGuest(name);

	await updatePlayerInRooms(guest.id, guest);
	return NextResponse.json(guest, { status: 201 });
}
