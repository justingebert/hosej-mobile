import { Check } from "lucide-react-native";
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { BREAKFAST, SongCover } from "@/components/onboarding/pictures";
import { NotificationPreview } from "@/components/settings/notification-preview";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { ResultBar } from "@/components/ui/result-bar";
import { Slider } from "@/components/ui/slider";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { newQuestionText } from "@/lib/notification-text";
import { KIND_NAMES } from "@/lib/question-kinds";
import { cn } from "@/lib/utils";

// What there is to try out in the intro. All of it is made up and stays here:
// nothing is sent anywhere.

const TOPPINGS = ["Pineapple", "Mushrooms", "Pepperoni", "Margherita"];

export function QuestionExample({
  picked,
  onPick,
}: {
  picked: string | null;
  onPick: (topping: string) => void;
}) {
  return (
    <View>
      <Text variant="heading" className="mb-3.5 px-1">
        Best pizza topping?
      </Text>
      <View className="gap-2.5" role="radiogroup">
        {TOPPINGS.map((topping) => {
          const selected = topping === picked;
          return (
            <HapticPressable
              key={topping}
              role="radio"
              accessibilityLabel={topping}
              accessibilityState={{ checked: selected }}
              onPress={() => onPick(topping)}
              className={cn(
                "min-h-[68px] justify-center rounded-[20px] px-[22px] py-3",
                selected ? "bg-primary" : "bg-card active:bg-control"
              )}
              style={{ borderCurve: "continuous" }}
            >
              <Text
                variant="heading"
                role="none"
                className={cn("font-semibold", selected && "text-primary-foreground")}
              >
                {topping}
              </Text>
            </HapticPressable>
          );
        })}
      </View>
    </View>
  );
}

const RESULTS = [
  { topping: "Pineapple", percent: 45 },
  { topping: "Mushrooms", percent: 20 },
  { topping: "Margherita", percent: 20 },
  { topping: "Pepperoni", percent: 15 },
];

export function ResultsExample({ picked }: { picked: string | null }) {
  return (
    <View className="gap-6">
      <View className="gap-2">
        {RESULTS.map(({ topping, percent }, index) => (
          <ResultBar
            key={topping}
            size="long"
            label={topping}
            percent={percent}
            leading={index === 0}
            mine={topping === picked}
            animate
          />
        ))}
      </View>
      <View className="gap-2">
        <Message from="Sam" text="No way pineapple won" />
        <Message from="Alex" text="I’m leaving this group" />
        <View
          className="max-w-[80%] self-end rounded-[20px] bg-primary px-3.5 py-[9px]"
          style={{ borderCurve: "continuous" }}
        >
          <Text className="text-primary-foreground">Best day of my life</Text>
        </View>
      </View>
    </View>
  );
}

function Message({ from, text }: { from: string; text: string }) {
  return (
    <View accessible accessibilityLabel={`${from}: ${text}`} className="flex-row items-end gap-2">
      <UserAvatar id={from} name={from} size={30} />
      <View
        className="max-w-[80%] shrink rounded-[20px] bg-card px-3.5 py-[9px]"
        style={{ borderCurve: "continuous" }}
      >
        <Text>{text}</Text>
      </View>
    </View>
  );
}

export function RallyExample() {
  const [picked, setPicked] = useState(1);

  return (
    <View>
      <Text variant="heading" className="mb-3.5 px-1">
        Show us your breakfast
      </Text>
      <View className="flex-row flex-wrap gap-2.5" role="radiogroup">
        {BREAKFAST.map(({ name, picture }, index) => (
          <HapticPressable
            key={name}
            role="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: index === picked }}
            onPress={() => setPicked(index)}
            className="h-[160px] grow basis-[45%] overflow-hidden rounded-[28px]"
            style={{ borderCurve: "continuous" }}
          >
            {picture}
            {index === picked ? (
              <View className="absolute bottom-2.5 right-2.5 size-9 items-center justify-center rounded-full bg-black">
                <Icon as={Check} size={20} strokeWidth={3} className="text-white" />
              </View>
            ) : null}
          </HapticPressable>
        ))}
      </View>
    </View>
  );
}

export function JukeboxExample() {
  const [score, setScore] = useState(82);

  return (
    <Card className="pb-[18px] pt-4">
      <View className="flex-row items-center gap-3.5">
        <View className="overflow-hidden rounded-[16px]" style={{ borderCurve: "continuous" }}>
          <SongCover size={60} />
        </View>
        <View className="flex-1">
          <Text className="font-semibold">Bohemian Rhapsody</Text>
          <Text className="text-muted-foreground">Queen</Text>
        </View>
      </View>
      <Text
        className="pb-4 pt-5 text-center text-[128px] font-bold leading-[132px] tracking-[-7px]"
        style={{ fontVariant: ["tabular-nums"] }}
        maxFontSizeMultiplier={1}
      >
        {score}
      </Text>
      <Slider
        label="Score from 1 to 100"
        min={1}
        max={100}
        value={score}
        onValueChange={(value) => setScore(Math.round(value))}
      />
    </Card>
  );
}

const IDEAS = [
  { kind: KIND_NAMES.users, text: "Who would survive the longest without a phone?" },
  { kind: KIND_NAMES.custom, text: "Where are we going this summer?" },
  { kind: KIND_NAMES.text, text: "What’s the worst present you ever got?" },
  { kind: KIND_NAMES.rating, text: "How good was last weekend?" },
  { kind: KIND_NAMES.pairing, text: "Who gets which job on the pirate ship?" },
  { kind: "Rally", text: "Show us your breakfast" },
];

export function CreateExample() {
  const [picked, setPicked] = useState(0);
  const { fontScale } = useWindowDimensions();

  return (
    <View className="gap-2.5">
      <Card tone="active" className="min-h-[210px] justify-end p-6">
        <Text variant="title" role="none" className="leading-[38px]" accessibilityLiveRegion="polite">
          {IDEAS[picked].text}
        </Text>
      </Card>
      <View className="flex-row flex-wrap gap-2">
        {IDEAS.map(({ kind }, index) => (
          <View key={kind} className={cn("grow", fontScale > 1.4 ? "basis-[45%]" : "basis-[30%]")}>
            <Chip
              size="small"
              label={kind}
              selected={index === picked}
              onPress={() => setPicked(index)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

export function NotificationsExample() {
  return (
    <Card className="gap-2.5 p-2.5 pt-2.5">
      <NotificationPreview {...newQuestionText("en", "default", "HoseJ")} />
      <NotificationPreview
        title="HoseJ Rally results are in 📷"
        body="The winner has been crowned. Go see who took it."
      />
    </Card>
  );
}
