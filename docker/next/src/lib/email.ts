import { z } from "zod";
import { EMAIL_MAX } from "@/lib/username";

export const emailSchema = z.email().max(EMAIL_MAX).toLowerCase();
