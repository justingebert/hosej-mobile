// What the profile and the name page show. Tests: node --test src/lib/profile.test.ts
import type { NotificationPrefs } from "./api/types/user";

/** The value next to "Notifications". `allowed`: the phone lets them through. */
export function notificationsLabel(prefs: NotificationPrefs, allowed: boolean): string {
  const values = Object.values(prefs);
  const on = values.filter(Boolean).length;
  if (!allowed || on === 0) return "Off";
  return on === values.length ? "All on" : `${on} of ${values.length} on`;
}

export const MAX_NAME_LENGTH = 50;

/** The name as it gets saved, or null while it can't be. */
export function cleanName(text: string): string | null {
  const name = text.trim();
  // The server calls everyone "New user" until they have a name, and asks again.
  if (!name || name.length > MAX_NAME_LENGTH || name === "New user") return null;
  return name;
}

/** The ID of an account in whatever was pasted. */
export function savedId(text: string): string | null {
  const match = text.match(/\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/i);
  return match ? match[0].toLowerCase() : null;
}

/** `status` is missing or 0 when the server was never reached. */
export function oldAccountProblem(status: number | undefined, message: string): string {
  if (status === 404) return "There’s no account with this ID. It may have been deleted.";
  if (status && status >= 400 && status < 500) return message;
  return "Check your connection and try again.";
}
