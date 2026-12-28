import {
  SheetFooter,
  SheetHeader,
  SheetSection,
  useSettingsDraft,
  type SettingsSheetProps,
} from "@/components/groups/feature-settings-sheet";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import type { GroupRalliesFeatureDTO } from "@/lib/api/types/group";
import { changedSettings, RALLY_RHYTHMS } from "@/lib/group-settings";

type Settings = GroupRalliesFeatureDTO["settings"];

const RHYTHMS = RALLY_RHYTHMS.map(({ short, everyDays }) => ({
  label: short,
  value: String(everyDays),
}));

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

  return (
    <Sheet {...sheetProps} className="gap-6">
      <SheetHeader title="Rally" action={canEdit ? "Cancel" : "Close"} onPress={cancel} />

      <SheetSection title="New Rally">
        <Segmented
          stretch
          disabled={!canEdit}
          options={RHYTHMS}
          value={String(draft.everyDays)}
          onChange={(value) => change({ everyDays: value === "null" ? null : Number(value) })}
        />
        <Text variant="secondary" className="text-muted-foreground">
          Whoever writes a Rally picks how many days there are for photos. Then everyone has one day
          to vote.
        </Text>
      </SheetSection>

      <SheetFooter canEdit={canEdit} adminName={adminName} onSave={save} />
    </Sheet>
  );
}
