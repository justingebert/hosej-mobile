import { Minus, Plus } from "lucide-react-native";
import { View } from "react-native";
import {
  SheetFooter,
  SheetHeader,
  SheetSection,
  useSettingsDraft,
  type SettingsSheetProps,
} from "@/components/groups/feature-settings-sheet";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import type { GroupRalliesFeatureDTO } from "@/lib/api/types/group";
import { changedSettings } from "@/lib/group-settings";

type Settings = GroupRalliesFeatureDTO["settings"];

const COUNTS = ["1", "2", "3"].map((count) => ({ label: count, value: count }));
const MAX_DAYS = 90;

export function RallySettingsSheet({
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
      const changes = changedSettings(opened, closed);
      if (changes) onSave(changes);
    },
  });
  const days = draft.rallyGapDays;

  return (
    <Sheet {...sheetProps} className="gap-6">
      <SheetHeader title="Rally" action={canEdit ? "Cancel" : "Close"} onPress={cancel} />

      <SheetSection title="At the same time">
        <Segmented
          stretch
          disabled={!canEdit}
          options={COUNTS}
          value={String(draft.rallyCount)}
          onChange={(count) => change({ rallyCount: Number(count) })}
        />
      </SheetSection>

      <SheetSection title="Break after each one">
        <View
          className="min-h-20 flex-row items-center justify-center gap-3 rounded-[28px] bg-card p-3.5"
          style={{ borderCurve: "continuous" }}
        >
          {canEdit ? (
            <DayButton
              label="One day less"
              icon={Minus}
              disabled={days <= 0}
              onPress={() => change({ rallyGapDays: days - 1 })}
            />
          ) : null}
          <View accessible accessibilityLiveRegion="polite" className="flex-1 items-center">
            <Text
              className="text-[48px] font-bold leading-[50px] tracking-[-1.9px]"
              maxFontSizeMultiplier={1.1}
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {days}
            </Text>
            <Text className="text-muted-foreground">{days === 1 ? "day" : "days"}</Text>
          </View>
          {canEdit ? (
            <DayButton
              label="One day more"
              icon={Plus}
              disabled={days >= MAX_DAYS}
              onPress={() => change({ rallyGapDays: days + 1 })}
            />
          ) : null}
        </View>
      </SheetSection>

      <SheetFooter canEdit={canEdit} adminName={adminName} onSave={save} />
    </Sheet>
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
      className="size-[52px]"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
    >
      <Icon as={icon} size={22} strokeWidth={2.4} />
    </Button>
  );
}
