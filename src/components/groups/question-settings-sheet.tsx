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
import type { GroupQuestionsFeatureDTO } from "@/lib/api/types/group";
import { changedSettings } from "@/lib/group-settings";

type Settings = GroupQuestionsFeatureDTO["settings"];

const COUNTS = ["1", "2", "3"].map((count) => ({ label: count, value: count }));

export function QuestionSettingsSheet({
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
      <SheetHeader title="Questions" action={canEdit ? "Cancel" : "Close"} onPress={cancel} />

      <SheetSection title="Questions a day">
        <Segmented
          stretch
          disabled={!canEdit}
          options={COUNTS}
          value={String(draft.questionCount)}
          onChange={(count) => change({ questionCount: Number(count) })}
        />
        <Text variant="secondary" className="text-muted-foreground">
          Your own questions come first, packs fill the gaps.
        </Text>
      </SheetSection>

      <SheetFooter canEdit={canEdit} adminName={adminName} onSave={save} />
    </Sheet>
  );
}
