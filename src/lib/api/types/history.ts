import type { QuestionType } from "./question";

/** What the history can be filtered by. */
export type HistoryKind = `${QuestionType}` | "rally" | "photobooth";

// GET /api/groups/:groupId/history/entries, newest first
export interface HistoryEntryDTO {
  type: "question" | "rally" | "photobooth";
  _id: string;
  /** The question, the Rally's task, or "Photobooth". */
  title: string;
  /** The day the question was asked, the Rally ended or the Photobooth started. */
  date: string;
  /** Only Rallies: the photo with the most votes, with a signed URL (1h). */
  photo?: { _id: string; url: string };
  /** Only Photobooths: up to three of the photos, the first ones, the same way. */
  photos?: { _id: string; url: string }[];
}
