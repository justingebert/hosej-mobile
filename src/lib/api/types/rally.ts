// Mirrors the web repo's rally routes under /api/groups/:groupId/rally.
// Hand-maintained on purpose: the backend's `ToDTO<IRally>` is derived from the
// mongoose model, so these narrower, serialization-correct shapes are the actual
// API contract.

export enum RallyStatus {
  Created = "created",
  Submission = "submission",
  Voting = "voting",
  Completed = "completed",
  /** What the server still says for `completed`, for app versions from before 2027. */
  Results = "results",
}

export interface RallyVoteDTO {
  user: string;
  time: string;
}

export interface RallySubmissionDTO {
  _id: string;
  userId: string;
  username: string;
  votes: RallyVoteDTO[];
}

// GET /api/groups/:groupId/rally — only submission/voting/results rallies. The
// server sends the raw document, so `submissions` carry S3 keys rather than URLs
// and there are no per-user flags: "did I vote / submit" is derived client-side
// from `userId` and `votes[].user` (see deriveUserState).
export interface RallyDTO {
  _id: string;
  groupId: string;
  task: string;
  status: RallyStatus;
  submissions: RallySubmissionDTO[];
  lengthInDays: number;
  // Photos close when the server's daily job runs, around 4:00 UTC. Null until it
  // starts. Only ever rendered as "N days left", see nightsLeft in lib/rally-state.ts.
  startTime: string | null;
  submissionEnd: string | null;
  /** When it ended, once it is finished. */
  votingEnd: string | null;
  createdBy: string;
  chat?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * What comes after the finished one. Null while one is running or when nothing is
 * waiting, `startsAt: null` when the group starts them by hand.
 */
export type NextRallyDTO = { startsAt: string | null } | null;

export interface RallyListResponseDTO {
  /** The running ones and the latest finished one. */
  rallies: RallyDTO[];
  next: NextRallyDTO;
  message?: string;
}

// GET /api/groups/:groupId/rally/:rallyId/submissions — same submissions, but
// with a signed `imageUrl` (1h) and the submitter's avatar, sorted by vote count
// descending.
export interface RallySubmissionWithUrlDTO extends RallySubmissionDTO {
  imageUrl: string;
  avatarUrl?: string;
}

export interface RallySubmissionsResponseDTO {
  submissions: RallySubmissionWithUrlDTO[];
}

// POST /api/groups/:groupId/rally — the creator picks how long submissions stay
// open and, if they like, the day it starts on.
export interface CreateRallyInput {
  task: string;
  lengthInDays: number;
  /** "2026-12-24", from tomorrow on. Without it, it waits for its turn. */
  startOn?: string;
}

export const MAX_RALLY_DAYS = 14;
export const DEFAULT_RALLY_DAYS = 3;
export const MAX_RALLY_TASK_LENGTH = 300;
