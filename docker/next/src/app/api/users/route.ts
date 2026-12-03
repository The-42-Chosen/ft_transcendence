import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { log } from "@/lib/log";
import { currentAccount } from "@/lib/session";
import { passwordSchema } from "@/lib/password";
import { emailSchema } from "@/lib/email";
import { duplicateMessage } from "@/lib/duplicate";
import { usernameSchema, usernameTaken } from "@/lib/usernameSchema";

const createUserSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  password: passwordSchema,
}).strict();

export async function GET() {
  const me = await currentAccount();

  if (!me) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const users = await db.orm.public.User.all();

  // No email here: this list is readable by every logged-in user
  const publicUsers = users.map((user) => ({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    lastSeen: user.lastSeen,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }));

  return NextResponse.json(publicUsers);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { email, username, password } = parsed.data;

    const existingEmail = await db.orm.public.User
      .where({ email })
      .first();

    if (existingEmail) {
      log.info({ service: "user", msg: "registration refused", reason: "email_taken" });
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 }
      );
    }

    if (await usernameTaken(username)) {
      log.info({ service: "user", msg: "registration refused", reason: "username_taken" });
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await db.orm.public.User.create({
      email,
      username,
      passwordHash,
    });
    log.info({ service: "user", msg: "user registered", user_id: user.id });

    return NextResponse.json(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        lastSeen: user.lastSeen,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      { status: 201 }
    );
  } catch (error) {
    const duplicate = duplicateMessage(error);

    if (duplicate) {
      log.info({ service: "user", msg: "registration refused", reason: "duplicate" });
      return NextResponse.json(
        { error: duplicate },
        { status: 409 }
      );
    }
    log.error({ service: "user", msg: "user creation failed", error: String(error) });

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
