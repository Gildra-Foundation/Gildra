import "server-only";
import { createHmac } from "node:crypto";

// Prevent an old tab writing its cached roster into a newly signed-in account.
export function accountKey(subject?: string) {
  return subject ? createHmac("sha256", process.env.AUTH_SECRET!).update("arcana:" + subject).digest("hex") : "";
}
