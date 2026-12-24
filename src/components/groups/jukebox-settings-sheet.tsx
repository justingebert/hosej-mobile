import { X } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import {
  SheetFooter,
  SheetHeader,
  SheetSection,
  useSettingsDraft,
  type SettingsSheetProps,
} from "@/components/groups/feature-settings-sheet";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Row, RowGroup } from "@/components/ui/row";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import type { GroupJukeboxFeatureDTO } from "@/lib/api/types/group";
import { changedSettings, jukeboxProblem, LAST_DAY, ordinal } from "@/lib/group-settings";
import { toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Settings = GroupJukeboxFeatureDTO["settings"];

const MAX_JUKEBOXES = 3;
const MAX_NAME_LENGTH = 40;
const NEW_NAMES = ["Jukebox", "Jukebox 2", "Jukebox 3"];
// Up to 28, so that every day exists in every month.
const WEEKS = [0, 1, 2, 3].map((week) => [1, 2, 3, 4, 5, 6, 7].map((day) => week * 7 + day));

export function JukeboxSettingsSheet({
  ref,
  settings,
  canEdit,
  adminName,
  onSave,
}: SettingsSheetProps & {
  settings: Settings;
  onSave: (changes: Partial<Settings>) => void;
}) {
  const { draft, change, sheetProps, save, cancel } = useSettingsDraft({
    ref,
    saved: settings,
    canEdit,
    onClose: (closed, opened) => {
      const names = closed.concurrent.map((name) => name.trim());
      const changes = changedSettings(opened, { ...closed, concurrent: names });
      if (!changes) return;

      const problem = jukeboxProblem(names, closed.activationDays);
      if (problem) toastError("Jukebox settings not saved", problem);
      else onSave(changes);
    },
  });
  const { concurrent: names, activationDays: days } = draft;

  const rename = (index: number, name: string) =>
    change({ concurrent: names.map((old, i) => (i === index ? name : old)) });
  const remove = (index: number) => change({ concurrent: names.filter((_, i) => i !== index) });
  const add = () => {
    const used = names.map((name) => name.trim().toLowerCase());
    const free = NEW_NAMES.find((name) => !used.includes(name.toLowerCase()));
    change({ concurrent: [...names, free ?? ""] });
  };
  const toggleDay = (day: number) =>
    change({
      activationDays: days.includes(day)
        ? days.filter((other) => other !== day)
        : [...days, day].sort((a, b) => a - b),
    });

  const day = (value: number) => ({
    selected: days.includes(value),
    disabled: !canEdit,
    onPress: () => toggleDay(value),
  });

  return (
    <Sheet {...sheetProps} fullHeight>
      <SheetHeader title="Jukebox" action={canEdit ? "Cancel" : "Close"} onPress={cancel} />

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 pb-2"
        keyboardShouldPersistTaps="handled"
      >
        <SheetSection title="Running side by side">
          <RowGroup>
            {names.map((name, index) =>
              canEdit ? (
                <Field
                  key={index}
                  value={name}
                  onChangeText={(value) => rename(index, value)}
                  accessibilityLabel={`Name of the ${ordinal(index + 1)} Jukebox`}
                  placeholder="Name"
                  maxLength={MAX_NAME_LENGTH}
                  returnKeyType="done"
                  className="min-h-[54px] rounded-none bg-transparent px-5"
                  inputClassName="px-0 font-semibold"
                  right={
                    names.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="-mr-3"
                        accessibilityLabel={`Remove ${name || "this Jukebox"}`}
                        onPress={() => remove(index)}
                      >
                        <Icon as={X} size={18} strokeWidth={2.4} className="text-muted-foreground" />
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <Row key={index} label={name} />
              )
            )}
            {canEdit && names.length < MAX_JUKEBOXES ? (
              <HapticPressable
                role="button"
                onPress={add}
                className="min-h-[54px] justify-center px-5 active:bg-control"
              >
                <Text className="font-semibold text-muted-foreground">
                  Add a {names.length === 1 ? "second" : "third"}
                </Text>
              </HapticPressable>
            ) : null}
          </RowGroup>
          {canEdit ? (
            <Text variant="secondary" className="text-muted-foreground">
              New names start with the next Jukebox.
              {names.length < settings.concurrent.length
                ? " With fewer names, the oldest one running disappears for everyone."
                : null}
            </Text>
          ) : null}
        </SheetSection>

        <SheetSection title="A new one starts on">
          <View className="gap-0.5">
            {WEEKS.map((week) => (
              <View key={week[0]} className="flex-row gap-1.5">
                {week.map((value) => (
                  <DayButton
                    key={value}
                    label={String(value)}
                    spoken={ordinal(value)}
                    className="flex-1"
                    {...day(value)}
                  />
                ))}
              </View>
            ))}
          </View>
          <DayButton
            label="Last day of the month"
            className="bg-card"
            {...day(LAST_DAY)}
          />
        </SheetSection>
      </ScrollView>

      <SheetFooter
        canEdit={canEdit}
        adminName={adminName}
        problem={jukeboxProblem(names, days)}
        onSave={save}
      />
    </Sheet>
  );
}

function DayButton({
  label,
  spoken = label,
  selected,
  disabled,
  onPress,
  className,
}: {
  label: string;
  /** Read out instead of the label. */
  spoken?: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
  className?: string;
}) {
  return (
    <HapticPressable
      onPress={onPress}
      disabled={disabled}
      role="button"
      accessibilityLabel={spoken}
      accessibilityState={{ selected, disabled }}
      className={cn(
        "min-h-11 items-center justify-center rounded-full",
        className,
        selected ? "bg-primary" : "active:bg-control"
      )}
    >
      <Text
        className={cn("font-semibold", selected && "text-primary-foreground")}
        maxFontSizeMultiplier={1.4}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {label}
      </Text>
    </HapticPressable>
  );
}
