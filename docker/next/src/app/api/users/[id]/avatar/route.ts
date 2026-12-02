import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { log } from "@/lib/log";
import { getPlayer } from "@/lib/player";
import { updatePlayerInRooms } from "@/lib/rooms";

import { mkdir, unlink, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";
import sharp from "sharp";

import { currentAccount } from "@/lib/session";
import { readFile } from "fs/promises";


export const runtime = "nodejs";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const MAX_INPUT_PIXELS = 4096 * 4096;
const AVATAR_SIZE = 256;

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

async function encodeAvatar(input: Buffer) {
  try {
    const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS });
    const { format } = await image.metadata();

    if (!ALLOWED_FORMATS.has(format)) {
      return null;
    }

    const data = await image
      .autoOrient()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover" })
      .webp({ quality: 85 })
      .toBuffer();

    return { data, format };
  } catch {
    return null;
  }
}

// POST

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = Number(id);

    if (!Number.isInteger(userId) || userId <= 0) {
      log.warn({service:'user', msg:'error avatar', reason: 'Invalid user id'})
      return NextResponse.json(
        { error: "Invalid user id" },
        { status: 400 }
      );
    }

    const currentUser = await currentAccount();

    if (!currentUser) {
      log.warn({service:'user', msg:'error avatar', reason: 'Unauthorized'})
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    if (currentUser.id !== userId) {
      log.warn({service:'user', msg:'error avatar', reason: 'Forbidden', user_id: currentUser.id})
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const user = await db.orm.public.User
      .where({ id: userId })
      .first();

    if (!user) {
      log.warn({service:'user', msg:'error avatar', reason: 'user not found'})
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("avatar");

    if (!(file instanceof File)) {
      log.info({service:'user', msg:'error avatar', reason: 'no file', user_id: currentUser.id})
      return NextResponse.json(
        { error: "Avatar file is required" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      log.info({service:'user', msg:'error avatar', reason: 'unknown extension', user_id: currentUser.id})
      return NextResponse.json(
        { error: "Only JPEG, PNG and WebP are allowed" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      log.info({service:'user', msg:'error avatar', reason: 'size avatar too big', user_id: currentUser.id})
      return NextResponse.json(
        { error: "Avatar must be between 1 byte and 2 MB" },
        { status: 400 }
      );
    }

    const avatar = await encodeAvatar(Buffer.from(await file.arrayBuffer()));

    if (!avatar) {
      log.info({service:'user', msg:'error avatar', reason: 'invalid image', user_id: currentUser.id})
      return NextResponse.json(
        { error: "Avatar must be a valid JPEG, PNG or WebP image of 4096 x 4096 pixels at most" },
        { status: 400 }
      );
    }

    const filename = `${userId}-${randomUUID()}.webp`;

    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "avatars"
    );

    await mkdir(uploadDir, { recursive: true });

    await writeFile(
      path.join(uploadDir, filename),
      avatar.data
    );

    const avatarUrl = `/uploads/avatars/${filename}`;

    const updatedUser = await db.orm.public.User
      .where({ id: userId })
      .update({ avatarUrl });
    log.info({service: 'user', msg: 'new avatar uploaded', user_id: userId, format: avatar.format});

    const previous = user.avatarUrl ? path.basename(user.avatarUrl) : null;

    if (previous && previous !== filename && previous.startsWith(`${userId}-`)) {
      await unlink(path.join(uploadDir, previous)).catch(() => undefined);
    }
    
    const player = await getPlayer();
    if (player && !player.guest) {
      await updatePlayerInRooms(player.id, player);
    }
    return NextResponse.json({ id: userId, avatarUrl });
  } catch (error) {
    log.error({service:'user', msg: 'error avatar', error: String(error)});
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    if (!user || !user.avatarUrl) {
      return NextResponse.json(
        { error: "Avatar not found" },
        { status: 404 }
      );
    }

    const filename = path.basename(user.avatarUrl);

    const avatarPath = path.join(
      process.cwd(),
      "public",
      "uploads",
      "avatars",
      filename
    );

    const file = await readFile(avatarPath);

    const extension = path.extname(filename).toLowerCase();

    const contentType =
      extension === ".png"
        ? "image/png"
        : extension === ".webp"
          ? "image/webp"
          : "image/jpeg";

    return new NextResponse(file, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    log.error({
      service: "user",
      msg: "error reading avatar",
      error: String(error),
    });

    return NextResponse.json(
      { error: "Avatar not found" },
      { status: 404 }
    );
  }
}
