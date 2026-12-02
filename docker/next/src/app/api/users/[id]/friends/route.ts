import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { currentAccount } from "@/lib/session";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await currentAccount();

  if (!me) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await params;
  const userId = Number(id);

  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json(
      { error: "Invalid user id" },
      { status: 400 }
    );
  }

  const user = await db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) {
    return NextResponse.json(
      { error: "User not found" },
      { status: 404 }
    );
  }

  const friendships = await db.orm.public.Friendship
    .where({ userId })
    .all();

  const friendIds = friendships.map((friendship) => friendship.friendId);

  const friends = await Promise.all(
    friendIds.map(async (friendId) => {
      return db.orm.public.User
        .where({ id: friendId })
        .first();
    })
  );

  return NextResponse.json(
    friends
      .filter((friend) => friend !== null)
      .map((friend) => ({
        id: friend!.id,
        username: friend!.username,
        displayName: friend!.displayName,
        avatarUrl: friend!.avatarUrl,
      }))
  );
}