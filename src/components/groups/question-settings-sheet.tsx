import { useImperativeHandle, useRef } from "react";
import { Alert, ScrollView, View } from "react-native";
import {
  ReadOnlyNote,
  SheetHeader,
  SheetSection,
  type SettingsSheetProps,
} from "@/components/groups/feature-settings-sheet";
import { Button } from "@/components/ui/button";
import { Row, RowGroup } from "@/components/ui/row";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useAddQuestionPack, useGroupPacks } from "@/lib/api/groups";
import type { GroupQuestionPackDTO } from "@/lib/api/types/group";

export function QuestionSettingsSheet({
  ref,
  groupId,
  canEdit,
  adminName,
}: SettingsSheetProps & { groupId: string }) {
  const sheet = useRef<SheetHandle>(null);
  const addPack = useAddQuestionPack(groupId);
  useImperativeHandle(ref, () => ({
    present: () => {
      addPack.reset();
      sheet.current?.present();
    },
  }));

  return (
    <Sheet ref={sheet} fullHeight>
      {/* Adding a pack counts at once, so there is nothing to save or cancel. */}
      <SheetHeader title="Questions" action="Close" onPress={() => sheet.current?.dismiss()} />
      <ScrollView className="flex-1" contentContainerClassName="pb-2">
        <SheetSection title="Packs">
          <Packs groupId={groupId} canEdit={canEdit} addPack={addPack} />
        </SheetSection>
      </ScrollView>
      {/* The usual message at the top of the page would be behind the sheet. */}
      {addPack.isError ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive">
          Couldn’t add the pack. Try again.
        </Text>
      ) : canEdit ? (
        <Text variant="secondary" className="text-muted-foreground">
          Once a pack is added, it stays.
        </Text>
      ) : (
        <ReadOnlyNote adminName={adminName} />
      )}
    </Sheet>
  );
}

function Packs({
  groupId,
  canEdit,
  addPack,
}: {
  groupId: string;
  canEdit: boolean;
  addPack: ReturnType<typeof useAddQuestionPack>;
}) {
  const { data: packs, isPending, isLoadingError, refetch } = useGroupPacks(groupId);

  const confirmAdd = ({ packId, name, questionCount }: GroupQuestionPackDTO) =>
    Alert.alert(
      `Add “${name}”?`,
      `Its ${questionCount} questions go into your group’s pool. Once a pack is added, it stays.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Add",
          // It may have been added after all, or by someone else before.
          onPress: () => addPack.mutate(packId, { onError: () => void refetch() }),
        },
      ]
    );

  if (isPending) {
    return (
      <View className="gap-2" accessible accessibilityLabel="Loading">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-[62px] rounded-[20px]" />
        ))}
      </View>
    );
  }

  if (isLoadingError) {
    return (
      <Button variant="link" size="sm" className="self-start px-0" onPress={() => refetch()}>
        <Text>Couldn’t load the packs · Try again</Text>
      </Button>
    );
  }

  if (packs.length === 0) {
    return <Text className="text-subtle-foreground">No packs in your group’s language yet</Text>;
  }

  // What you can still add would otherwise hide below everything you have.
  const sorted = [...packs].sort((a, b) => Number(a.added) - Number(b.added));

  return (
    <RowGroup>
      {sorted.map((pack) => {
        const adding = addPack.isPending && addPack.variables === pack.packId;
        return (
          <Row
            key={pack.packId}
            label={pack.name}
            description={`${pack.questionCount} questions`}
            value={pack.added ? "Added" : undefined}
            className="min-h-[62px]"
          >
            {canEdit && !pack.added ? (
              <Button
                accessibilityLabel={`Add ${pack.name}`}
                disabled={addPack.isPending}
                onPress={() => confirmAdd(pack)}
              >
                <Text>{adding ? "Adding" : "Add"}</Text>
              </Button>
            ) : null}
          </Row>
        );
      })}
    </RowGroup>
  );
}
