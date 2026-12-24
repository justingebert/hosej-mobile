// Joining with an invite. Tests: node --test src/lib/invite.test.ts

/** The code from a whole invite link, from a message with one in it, or on its own. */
export function inviteCode(text: string): string | null {
  const inLink = text.match(/\/join\/([A-Za-z0-9]+)/);
  if (inLink) return inLink[1];
  const alone = text.trim();
  return /^[A-Za-z0-9]+$/.test(alone) ? alone : null;
}

/** `status` is missing or 0 when the server was never reached. */
export function joinErrorText(status: number | undefined, message: string): string {
  if (status === 404) return "This invite link doesn’t work anymore. Ask for a new one.";
  if (status && status >= 400 && status < 500) return message;
  return "Check your connection and try again.";
}

/** Under the group's name on an invite. */
export function alreadyInText(memberCount: number): string {
  return memberCount === 1 ? "1 person is already in" : `${memberCount} people are already in`;
}
