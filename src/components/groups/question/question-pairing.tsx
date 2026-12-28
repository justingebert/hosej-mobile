import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { Button } from "@/components/ui/button";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PairingKeySource } from "@/lib/api/types/question";
import { pairingKeys, personByName, textLines, valuesFor, type Voter } from "@/lib/question-state";
import { cn } from "@/lib/utils";
import { Answer, type VotingProps } from "./answer";
import { usePageSize } from "./use-page-size";

/** One row per person (or thing), and a sheet to choose what they get. */
export function PairingVoting({ question, draft, onChange, people }: VotingProps) {
  const sheet = useRef<SheetHandle>(null);
  const [openKey, setOpenKey] = useState("");
  const { width, height, fontScale } = usePageSize();

  const pairs = draft && !Array.isArray(draft) ? draft : {};
  const withFaces = question.pairing?.keySource === PairingKeySource.Members;
  const rows = pairingKeys(question)
    .map((key): { key: string; person: Voter | null; label: string } => {
      const person = withFaces ? personByName(key, people) : null;
      return { key, person, label: person?.label ?? key.trim() };
    })
    .sort((a, b) => Number(b.person?.label === "You") - Number(a.person?.label === "You"));

  const open = rows.find(({ key }) => key === openKey);
  const current = pairs[openKey];
  const values = valuesFor(question, pairs, openKey);
  // A sheet that scrolls needs a height, the others are as tall as their content.
  const listHeight = values.reduce((sum, value) => {
    const size = 17 * Math.min(fontScale, 2);
    return sum + Math.max(48, textLines(value, size, width - 36) * size * 1.3 + 22) + 6;
  }, 0);
  const scrolls = !(listHeight < height * 0.6);

  const choose = (value: string | null) => {
    const next = { ...pairs };
    if (value === null) delete next[openKey];
    else next[openKey] = value;
    onChange(next);
    sheet.current?.dismiss();
  };

  return (
    <View className="gap-2">
      {rows.map(({ key, person, label }) => {
        const value = pairs[key];
        return (
          <HapticPressable
            key={key}
            role="button"
            accessibilityLabel={`${label}, ${value ?? "Choose"}`}
            onPress={() => {
              setOpenKey(key);
              sheet.current?.present();
            }}
            className="min-h-16 flex-row items-center gap-3 rounded-[20px] bg-card px-4 py-2.5 active:bg-control"
            style={{ borderCurve: "continuous" }}
          >
            {person ? <UserAvatar {...person} /> : null}
            <View className="flex-1">
              <Text className="font-semibold" maxFontSizeMultiplier={1.6}>
                {label}
              </Text>
              {value ? (
                <Text variant="secondary" className="text-muted-foreground">
                  {value}
                </Text>
              ) : null}
            </View>
            {value ? null : (
              <Text className="text-muted-foreground" maxFontSizeMultiplier={1.6}>
                Choose
              </Text>
            )}
          </HapticPressable>
        );
      })}

      <Sheet ref={sheet} height={scrolls ? height * 0.75 : undefined}>
        <View className="flex-row items-center gap-3">
          {open?.person ? <UserAvatar {...open.person} /> : null}
          <Text variant="heading" className="flex-1">
            {open?.label === "You" ? "What do you get?" : `What does ${open?.label} get?`}
          </Text>
        </View>
        <ScrollView className={cn(scrolls && "flex-1")} scrollEnabled={scrolls}>
          <View className="gap-1.5">
            {values.map((value) => (
              <Answer
                key={value}
                label={value}
                selected={value === current}
                onPress={() => choose(value)}
                className="min-h-12 justify-center rounded-[20px] px-[18px] py-[11px]"
              >
                <Text
                  className={cn("font-medium", value === current && "text-primary-foreground")}
                >
                  {value}
                </Text>
              </Answer>
            ))}
            {values.length === 0 ? (
              <Text className="text-subtle-foreground">Nothing left to choose</Text>
            ) : null}
          </View>
        </ScrollView>
        {current ? (
          <Button variant="secondary" size="lg" onPress={() => choose(null)}>
            <Text>Take it back</Text>
          </Button>
        ) : null}
      </Sheet>
    </View>
  );
}
