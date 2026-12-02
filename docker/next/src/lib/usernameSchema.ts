import "server-only";
import { z } from "zod";
import { db } from "@/prisma/db";
import { USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from "@/lib/username";

export const usernameSchema = z
	.string()
	.min(USERNAME_MIN)
	.max(USERNAME_MAX)
	.regex(
		new RegExp(`^${USERNAME_PATTERN}$`),
		"Username can only contain letters, numbers, _ and -"
	);

export async function usernameTaken(username: string, exceptId?: number) {
	const pattern = username.replace(/[\\%_]/g, "\\$&");

	const users = await db.orm.public.User
		.where((user) => user.username.ilike(pattern))
		.all();

	return users.some((user) => user.id !== exceptId);
}
