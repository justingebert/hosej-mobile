import { Minus, Plus } from "lucide-react-native";
import { useState } from "react";
import { Keyboard, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Row, RowGroup } from "@/components/ui/row";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useCreateRally } from "@/lib/api/rally";
import {
  DEFAULT_RALLY_DAYS,
  MAX_RALLY_DAYS,
  MAX_RALLY_TASK_LENGTH,
} from "@/lib/api/types/rally";
import { useGroupId } from "@/lib/group-id";
import { dayString, tomorrow } from "@/lib/rally-state";
import { toastSuccess } from "@/lib/toast";

type Draft = { task: string; days: number; startOn: Date | null };

const EMPTY: Draft = { task: "", days: DEFAULT_RALLY_DAYS, startOn: null };

/** The Rally side of the Create page, which does the scrolling. */
export function CreateRallyScreen() {
  const createRally = useCreateRally(useGroupId());
  const [draft, setDraft] = useState(EMPTY);
  const { task, days, startOn } = draft;

  const create = () => {
    Keyboard.dismiss();
    createRally.mutate(
      {
        task: task.trim(),
        lengthInDays: days,
        ...(startOn ? { startOn: dayString(startOn) } : {}),
      },
      {
        onSuccess: () => {
          // Unless they are already writing the next one.
          setDraft((now) => (now === draft ? EMPTY : now));
          toastSuccess(
            startOn
              ? `Your Rally starts on ${startOn.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`
              : "Your Rally is in line"
          );
        },
      }
    );
  };

  return (
    <>
      <Card className="py-[7px]">
        <Field
          multiline
          value={task}
          onChangeText={(text) => setDraft({ ...draft, task: text })}
          placeholder="What should everyone take a photo of?"
          maxLength={MAX_RALLY_TASK_LENGTH}
          maxFontSizeMultiplier={1.3}
          className="bg-transparent px-0"
          inputClassName="min-h-[154px] px-0 text-[28px] font-bold leading-[33px]"
        />
      </Card>
      <RowGroup>
        <Row label="Days for photos" className="pr-1.5">
          <View className="flex-row items-center">
            <DayButton
              label="One day less"
              icon={Minus}
              disabled={days <= 1}
              onPress={() => setDraft({ ...draft, days: days - 1 })}
            />
            <Text
              accessibilityLabel={`${days} ${days === 1 ? "day" : "days"}`}
              accessibilityLiveRegion="polite"
              className="min-w-10 text-center font-semibold"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {days}
            </Text>
            <DayButton
              label="One day more"
              icon={Plus}
              disabled={days >= MAX_RALLY_DAYS}
              onPress={() => setDraft({ ...draft, days: days + 1 })}
            />
          </View>
        </Row>
        <Row label="Start on a certain day">
          <Switch
            label="Start on a certain day"
            value={startOn !== null}
            onValueChange={(on) => {
              Keyboard.dismiss();
              setDraft({ ...draft, startOn: on ? tomorrow() : null });
            }}
          />
        </Row>
        {startOn ? (
          <Row label="Day" className="pr-3.5">
            <DatePicker
              value={startOn}
              minimumDate={tomorrow()}
              onChange={(date) => setDraft({ ...draft, startOn: date })}
            />
          </Row>
        ) : null}
      </RowGroup>
      <Button
        size="lg"
        className="mt-auto"
        disabled={!task.trim() || createRally.isPending}
        onPress={create}
      >
        <Text>Create Rally</Text>
      </Button>
    </>
  );
}

function DayButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: typeof Plus;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant="secondary"
      size="icon"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
    >
      <Icon as={icon} size={18} strokeWidth={2.4} />
    </Button>
  );
}
