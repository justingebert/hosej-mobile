import { Segmented } from "@/components/ui/segmented";
import type { FlatQuestionItem } from "./types";

export function QuestionTabs({
  activeQuestionId,
  questions,
  onSelect,
}: {
  activeQuestionId: string;
  questions: FlatQuestionItem[];
  onSelect: (questionId: string) => void;
}) {
  return (
    <Segmented
      stretch
      options={questions.map(({ question, label }) => ({ label, value: question._id }))}
      value={activeQuestionId}
      onChange={onSelect}
    />
  );
}
