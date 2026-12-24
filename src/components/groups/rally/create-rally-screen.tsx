import { useState } from "react";
import { Keyboard } from "react-native";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { useCreateRally } from "@/lib/api/rally";
import {
  DEFAULT_RALLY_LENGTH_DAYS,
  MAX_RALLY_TASK_LENGTH,
  RALLY_LENGTH_OPTIONS,
} from "@/lib/api/types/rally";
import { useGroupId } from "@/lib/group-id";
import { toastSuccess } from "@/lib/toast";

const DAYS = RALLY_LENGTH_OPTIONS.map((days) => ({ label: String(days), value: String(days) }));
const EMPTY = { task: "", days: String(DEFAULT_RALLY_LENGTH_DAYS) };

/** The Rally side of the Create page, which does the scrolling. */
export function CreateRallyScreen() {
  const createRally = useCreateRally(useGroupId());
  const [draft, setDraft] = useState(EMPTY);

  const create = () => {
    Keyboard.dismiss();
    createRally.mutate(
      { task: draft.task.trim(), lengthInDays: Number(draft.days) },
      {
        onSuccess: () => {
          // Unless they are already writing the next one.
          setDraft((now) => (now === draft ? EMPTY : now));
          toastSuccess("Your Rally is in the pool");
        },
      }
    );
  };

  return (
    <>
      <Card className="py-[7px]">
        <Field
          multiline
          value={draft.task}
          onChangeText={(task) => setDraft({ ...draft, task })}
          placeholder="What should everyone take a photo of?"
          maxLength={MAX_RALLY_TASK_LENGTH}
          maxFontSizeMultiplier={1.3}
          className="bg-transparent px-0"
          inputClassName="min-h-[154px] px-0 text-[28px] font-bold leading-[33px]"
        />
      </Card>
      <Card size="small" className="gap-3 rounded-[32px] px-4">
        <Text role="heading" className="px-1 font-semibold">
          Days to send a photo
        </Text>
        <Segmented
          stretch
          options={DAYS}
          value={draft.days}
          onChange={(days) => setDraft({ ...draft, days })}
        />
      </Card>
      <Button
        size="lg"
        className="mt-auto"
        disabled={!draft.task.trim() || createRally.isPending}
        onPress={create}
      >
        <Text>Create Rally</Text>
      </Button>
    </>
  );
}
