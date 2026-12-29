import type { QuestionType } from "./question";

/** What the history can be filtered by. */
export type HistoryKind = `${QuestionType}` | "rally";

// GET /api/groups/:groupId/history/entries, newest first
export interface HistoryEntryDTO {
  type: "question" | "rally";
  _id: string;
  /** The question, or the Rally's task. */
  title: string;
  /** The day the question was asked, or the Rally ended. */
  date: string;
  /** Only Rallies: the photo with the most votes, with a signed URL (1h). */
  photo?: { _id: string; url: string };
}
