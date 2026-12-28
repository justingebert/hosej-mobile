import { Meh, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { CardColors } from "@/components/ui/card";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useRateQuestion } from "@/lib/api/questions";
import type { QuestionWithUserStateDTO } from "@/lib/api/types/question";
import { cn } from "@/lib/utils";

const RATINGS = [
  { value: "bad", icon: ThumbsDown, label: "Bad" },
  { value: "ok", icon: Meh, label: "OK" },
  { value: "good", icon: ThumbsUp, label: "Good" },
] as const;

/** What you think of the question itself. Asked once, right after voting. */
export function QuestionRating({ question }: { question: QuestionWithUserStateDTO }) {
  const rate = useRateQuestion(question.groupId);
  const rated = question.userRating;
  const [isDone, setIsDone] = useState(false);

  // Long enough to read "Thanks", or to correct a wrong tap.
  useEffect(() => {
    if (!rated) return;
    const timer = setTimeout(() => setIsDone(true), 2000);
    return () => clearTimeout(timer);
  }, [rated]);

  if (isDone) return null;

  return (
    <CardColors>
      <View className="mb-2.5 flex-row flex-wrap items-center justify-between gap-2">
        <Text className="shrink font-medium" accessibilityLiveRegion="polite">
          {rated ? "Thanks" : "How was this question?"}
        </Text>
        <View className="flex-row gap-1.5" role="radiogroup">
          {RATINGS.map(({ value, icon, label }) => {
            const selected = rated === value;
            return (
              <HapticPressable
                key={value}
                role="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  if (!selected) rate.mutate({ questionId: question._id, rating: value });
                }}
                className={cn(
                  "h-11 w-[52px] items-center justify-center rounded-full",
                  selected ? "bg-primary" : "bg-card active:bg-control"
                )}
              >
                <Icon
                  as={icon}
                  size={20}
                  className={selected ? "text-primary-foreground" : undefined}
                />
              </HapticPressable>
            );
          })}
        </View>
      </View>
    </CardColors>
  );
}
