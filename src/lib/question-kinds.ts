import type { QuestionType } from "@/lib/api/types/question";

/** What each kind of question is called, everywhere in the app. */
export const KIND_NAMES: Record<`${QuestionType}`, string> = {
  custom: "Custom",
  users: "People",
  text: "Text",
  rating: "Rating",
  pairing: "Pairing",
  image: "Pictures",
};
