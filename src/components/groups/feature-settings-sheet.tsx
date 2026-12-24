import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import type { SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";

export type SettingsSheetRef = { present: () => void };

/** What every settings sheet gets. */
export type SettingsSheetProps = {
  ref: Ref<SettingsSheetRef>;
  canEdit: boolean;
  /** Who can change it, for everyone else. */
  adminName?: string;
};

/**
 * The draft of a settings sheet. It starts from what is saved each time the sheet
 * opens, and `onClose` gets it however the sheet closes, except through Cancel.
 */
export function useSettingsDraft<S extends object>({
  ref,
  saved,
  canEdit,
  onClose,
}: Pick<SettingsSheetProps, "ref" | "canEdit"> & {
  saved: S;
  /** `opened` is what the draft started from: someone else may have saved since. */
  onClose: (draft: S, opened: S) => void;
}) {
  const sheet = useRef<SheetHandle>(null);
  const cancelled = useRef(false);
  const [opened, setOpened] = useState(saved);
  const [draft, setDraft] = useState(saved);

  useImperativeHandle(ref, () => ({
    present: () => {
      cancelled.current = false;
      setOpened(saved);
      setDraft(saved);
      sheet.current?.present();
    },
  }));

  return {
    draft,
    change: (part: Partial<S>) => setDraft((current) => ({ ...current, ...part })),
    sheetProps: {
      ref: sheet,
      onDismiss: () => {
        if (canEdit && !cancelled.current) onClose(draft, opened);
      },
    },
    save: () => sheet.current?.dismiss(),
    cancel: () => {
      cancelled.current = true;
      sheet.current?.dismiss();
    },
  };
}

export function SheetHeader({
  title,
  action,
  onPress,
}: {
  title: string;
  action: "Cancel" | "Close";
  onPress: () => void;
}) {
  return (
    <View className="min-h-11 flex-row items-center justify-between gap-3">
      <Text variant="question" className="shrink">
        {title}
      </Text>
      <Button variant="ghost" className="px-0" onPress={onPress}>
        <Text className="font-normal text-muted-foreground">{action}</Text>
      </Button>
    </View>
  );
}

export function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text role="heading" className="font-semibold">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function ReadOnlyNote({ adminName }: { adminName?: string }) {
  return (
    <Text variant="secondary" className="text-muted-foreground">
      Only {adminName ?? "the admin"} can change this.
    </Text>
  );
}

/** Below the settings: the button, or why there is none. */
export function SheetFooter({
  canEdit,
  adminName,
  problem,
  onSave,
}: Omit<SettingsSheetProps, "ref"> & {
  /** Why it can't be saved like this. */
  problem?: string | null;
  onSave: () => void;
}) {
  if (!canEdit) return <ReadOnlyNote adminName={adminName} />;

  return (
    <View className="gap-2">
      {problem ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive">
          {problem}
        </Text>
      ) : null}
      <Button size="lg" disabled={!!problem} onPress={onSave}>
        <Text>Save</Text>
      </Button>
    </View>
  );
}
