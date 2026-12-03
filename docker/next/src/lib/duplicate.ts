const MESSAGES: Record<string, string> = {
  User_email_key: "Email already exists",
  User_username_key: "Username already exists",
};

export function duplicateMessage(error: unknown): string | null {
  const { sqlState, constraint } = (error ?? {}) as { sqlState?: string; constraint?: string };

  if (sqlState !== "23505") {
    return null;
  }
  return MESSAGES[constraint ?? ""] ?? "Already exists";
}
