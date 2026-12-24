import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { UserAvatar, type Person } from "@/components/ui/user-avatar";
import type { QuestionType } from "@/lib/api/types/question";
import { KIND_NAMES } from "@/lib/question-kinds";

export type HistoryFilter = {
  kinds: `${QuestionType}`[];
  /** Ids of the people who wrote it. */
  people: string[];
};

export const NO_FILTER: HistoryFilter = { kinds: [], people: [] };

const KINDS = Object.keys(KIND_NAMES) as HistoryFilter["kinds"];

type Props = {
  filter: HistoryFilter;
  people: Person[];
  onApply: (filter: HistoryFilter) => void;
};

export function GroupHistoryFilterSheet({
  ref,
  ...props
}: Props & { ref: Ref<Pick<SheetHandle, "present">> }) {
  const sheet = useRef<SheetHandle>(null);
  // Starts over from the filter in use every time it opens.
  const [opened, setOpened] = useState(0);

  useImperativeHandle(ref, () => ({
    present: () => {
      setOpened((times) => times + 1);
      sheet.current?.present();
    },
  }));

  return (
    <Sheet ref={sheet}>
      <FilterForm key={opened} {...props} onClose={() => sheet.current?.dismiss()} />
    </Sheet>
  );
}

function FilterForm({ filter, people, onApply, onClose }: Props & { onClose: () => void }) {
  const [draft, setDraft] = useState(filter);
  const { height } = useWindowDimensions();

  return (
    <>
      <View className="flex-row items-center justify-between">
        <Text variant="question">Filter</Text>
        <Button variant="ghost" className="-mr-3 px-3" onPress={onClose}>
          <Text className="font-normal text-muted-foreground">Cancel</Text>
        </Button>
      </View>

      <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.55 }}>
        <Text role="heading" className="mb-2 font-semibold">
          Kind
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {KINDS.map((kind) => (
            <Chip
              key={kind}
              label={KIND_NAMES[kind]}
              selected={draft.kinds.includes(kind)}
              onPress={() => setDraft({ ...draft, kinds: toggled(draft.kinds, kind) })}
            />
          ))}
        </View>

        {people.length > 0 ? (
          <>
            <Text role="heading" className="mb-2 mt-[22px] font-semibold">
              Written by
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {people.map((person) => (
                <Chip
                  key={person.id}
                  label={person.name}
                  left={<UserAvatar {...person} size={34} />}
                  selected={draft.people.includes(person.id ?? "")}
                  onPress={() =>
                    setDraft({ ...draft, people: toggled(draft.people, person.id ?? "") })
                  }
                />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <View className="flex-row gap-2">
        <Button size="lg" variant="secondary" onPress={() => setDraft(NO_FILTER)}>
          <Text>Clear</Text>
        </Button>
        <Button
          size="lg"
          className="flex-1"
          onPress={() => {
            onApply(draft);
            onClose();
          }}
        >
          <Text>Show questions</Text>
        </Button>
      </View>
    </>
  );
}

/** Sorted, so the same choice is the same filter in whatever order it was made. */
function toggled<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((other) => other !== value) : [...list, value].sort();
}
