import { AnswerFields } from "@/components/groups/question/answer-fields";
import { Row, RowGroup } from "@/components/ui/row";
import { Switch } from "@/components/ui/switch";
import { missingChoices, type QuestionDraft } from "@/lib/question-draft";

/** The part of the form for Pairing: who or what gets one, and what there is to get. */
export function PairingConfig({
  draft,
  memberNames,
  onChange,
}: {
  draft: QuestionDraft;
  /** Missing until the group has loaded. */
  memberNames?: string[];
  onChange: (changes: Partial<QuestionDraft>) => void;
}) {
  const missing = missingChoices(draft, memberNames);

  return (
    <>
      <RowGroup>
        <Row label="Everyone in the group gets one">
          <Switch
            label="Everyone in the group gets one"
            value={draft.everyone}
            onValueChange={(everyone) => onChange({ everyone })}
          />
        </Row>
      </RowGroup>
      {draft.everyone ? null : (
        <AnswerFields
          name="Who or what"
          add="Add another one"
          items={draft.things}
          onChange={(things) => onChange({ things })}
        />
      )}
      <AnswerFields
        name="Choice"
        add="Add a choice"
        items={draft.choices}
        onChange={(choices) => onChange({ choices })}
      />
      <RowGroup>
        <Row
          label="Choices can repeat"
          description={
            missing > 0
              ? `Add ${missing} more, so there is one for ${draft.everyone ? "everyone" : "each"}.`
              : undefined
          }
        >
          <Switch
            label="Choices can repeat"
            value={draft.repeat}
            onValueChange={(repeat) => onChange({ repeat })}
          />
        </Row>
      </RowGroup>
    </>
  );
}
