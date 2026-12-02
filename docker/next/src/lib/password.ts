import { z } from "zod";
import bcrypt from "bcryptjs";

export const PASSWORD_MIN = 8;

export const PASSWORD_LOWERCASE_REGEX = /[a-z]/;
export const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;
export const PASSWORD_NUMBER_REGEX = /[0-9]/;
export const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9]/;

// bcrypt only reads the first 72 bytes (bytes, not characters: "é" counts for 2).
// A longer password would be accepted with any ending, so it is refused instead.
export const passwordSchema = z
	.string()
	.min(PASSWORD_MIN, `password must contain $PASSWORD_MIN mimnimum caracters`)
	.regex(PASSWORD_LOWERCASE_REGEX, `password must contain at least one lowercase letter`)
	.regex(PASSWORD_UPPERCASE_REGEX, `password must contain at least one uppercase letter`)
	.regex(PASSWORD_NUMBER_REGEX, `password must contain at least one number`)
	.regex(PASSWORD_SPECIAL_REGEX, `password must contain at least one special character`)
	.refine((password) => !bcrypt.truncates(password), {
		message: "Password too long (72 bytes max)",
	});
