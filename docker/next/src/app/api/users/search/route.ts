import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { currentAccount } from "@/lib/session";

export async function GET(request: Request) {
  const me = await currentAccount();

  if (!me) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim().toLowerCase();

  if (!query) {
    return NextResponse.json([]);
  }

  const users = await db.orm.public.User.all();

  const results = users
    .filter((user) => {
      if (user.id === me.id) return false;
      const username = user.username.toLowerCase();
      const displayName = (user.displayName ?? "").toLowerCase();
      return username.includes(query) || displayName.includes(query);
    })
    .slice(0, 10)
    .map((user) => ({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
    }));

  return NextResponse.json(results);
}