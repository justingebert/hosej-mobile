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
import type { GroupPhotoboothFeatureDTO } from "@/lib/api/types/group";
import { changedSettings, PHOTOBOOTH_RHYTHMS } from "@/lib/group-settings";

type Settings = GroupPhotoboothFeatureDTO["settings"];

const RHYTHMS = PHOTOBOOTH_RHYTHMS.map(({ short, perWeek }) => ({
  label: short,
  value: String(perWeek),
}));

export function PhotoboothSettingsSheet({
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
      <SheetHeader title="Photobooth" action={canEdit ? "Cancel" : "Close"} onPress={cancel} />

      <SheetSection title="Times a week">
        <Segmented
          stretch
          disabled={!canEdit}
          options={RHYTHMS}
          value={String(draft.perWeek)}
          onChange={(value) => change({ perWeek: Number(value) })}
        />
        <Text variant="secondary" className="text-muted-foreground">
          It comes at a surprise time between 10:00 and 22:00, for everyone at once.
        </Text>
      </SheetSection>

      <SheetFooter canEdit={canEdit} adminName={adminName} onSave={save} />
    </Sheet>
  );
}
