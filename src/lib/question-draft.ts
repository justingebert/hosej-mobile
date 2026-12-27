// The rules of the form for a new question. Tests: node --test src/lib/question-draft.test.ts
import type {
  CreateQuestionInput,
  PairingKeySource,
  PairingMode,
  QuestionType,
} from "./api/types/question";

/** Questions with pictures as answers can't be written in the app. */
export type QuestionKind = Exclude<`${QuestionType}`, "image">;

/**
 * Everything typed so far, for all kinds at once: changing the kind changes
 * nothing else, so what was typed is still there when you come back to it.
 */
export type QuestionDraft = {
  question: string;
  kind: QuestionKind;
  /** Custom. */
  answers: string[];
  /** Custom and People: more than one answer. */
  several: boolean;
  /** Custom: voters can add an answer. null until the writer touches it. */
  othersCanAdd: boolean | null;
  /** Pairing: everyone in the group gets a choice, or else these `things` do. */
  everyone: boolean;
  things: string[];
  choices: string[];
  /** Pairing: a choice can be used more than once. */
  repeat: boolean;
};

export const EMPTY_DRAFT: QuestionDraft = {
  question: "",
  kind: "custom",
  answers: ["", ""],
  several: false,
  othersCanAdd: null,
  everyone: true,
  things: ["", ""],
  choices: ["", ""],
  repeat: true,
};

/** `memberNames` is missing until the group has loaded. */
export function isReady(draft: QuestionDraft, memberNames: string[] | undefined): boolean {
  if (!draft.question.trim()) return false;
  if (draft.kind === "custom") return different(draft.answers).length >= 2;
  if (draft.kind === "pairing") {
    return (
      (draft.everyone ? !!memberNames?.length : different(draft.things).length >= 2) &&
      different(draft.choices).length >= 2 &&
      missingChoices(draft, memberNames) === 0
    );
  }
  return true;
}

/** Pairing, when choices can't repeat: how many more it takes until there is one for each. */
export function missingChoices(draft: QuestionDraft, memberNames: string[] = []): number {
  if (draft.repeat) return 0;
  return Math.max(0, pairingKeys(draft, memberNames).length - different(draft.choices).length);
}

/** With only two answers it is often one or the other, so it starts from three. */
export const canOthersAdd = ({ othersCanAdd, answers }: QuestionDraft) =>
  othersCanAdd ?? different(answers).length > 2;

/** What the server gets: only the parts that belong to the kind. */
export function questionInput(
  draft: QuestionDraft,
  memberNames: string[] = []
): Omit<CreateQuestionInput, "category" | "submittedBy" | "image"> {
  const { kind } = draft;
  return {
    questionType: kind as QuestionType,
    question: draft.question.trim(),
    multiSelect: (kind === "custom" || kind === "users") && draft.several,
    options: kind === "custom" ? different(draft.answers) : [],
    allowNewOptions: kind === "custom" ? canOthersAdd(draft) : undefined,
    pairing:
      kind === "pairing"
        ? {
            keySource: (draft.everyone ? "members" : "custom") as PairingKeySource,
            mode: (draft.repeat ? "open" : "exclusive") as PairingMode,
            keys: pairingKeys(draft, memberNames),
            values: different(draft.choices),
          }
        : undefined,
  };
}

/** Two fields always stay on the page. */
export function withoutItem(items: string[], index: number): string[] {
  const rest = items.filter((_, i) => i !== index);
  return rest.length < 2 ? [...rest, ""] : rest;
}

function pairingKeys(draft: QuestionDraft, memberNames: string[]): string[] {
  // Two people with the same name share one place: a vote is stored by name.
  return draft.everyone ? [...new Set(memberNames)] : different(draft.things);
}

/** Without empty ones and without the same thing twice, in whatever spelling. */
function different(items: string[]): string[] {
  const seen = new Set<string>();
  return items.flatMap((item) => {
    const text = item.trim();
    const key = text.toLowerCase();
    if (!text || seen.has(key)) return [];
    seen.add(key);
    return [text];
  });
}
