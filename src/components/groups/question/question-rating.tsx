import { Meh, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { View } from "react-native";
import { Card } from "@/components/ui/card";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useRateQuestion } from "@/lib/api/questions";
import type { QuestionDTO, QuestionWithUserStateDTO } from "@/lib/api/types/question";
import { cn } from "@/lib/utils";

const RATINGS = [
  { value: "bad", icon: ThumbsDown, label: "Bad" },
  { value: "ok", icon: Meh, label: "OK" },
  { value: "good", icon: ThumbsUp, label: "Good" },
] as const;

/** What you think of the question itself. The counts show once you have said it. */
export function QuestionRating({ question }: { question: QuestionWithUserStateDTO }) {
  const rate = useRateQuestion(question.groupId);
  const rated = question.userRating;

  return (
    <Card
      size="section"
      className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 pl-4"
    >
      <Text className="shrink text-subtle-foreground">
        {rated ? "Thanks" : "How was this question?"}
      </Text>
      <View className="flex-row gap-1.5">
        {RATINGS.map(({ value, icon, label }) => {
          const selected = rated === value;
          const count = question.rating[value].length;
          const color = selected ? "text-primary-foreground" : undefined;
          return (
            <HapticPressable
              key={value}
              role="radio"
              accessibilityLabel={rated ? `${label}, ${count}` : label}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                if (!selected) rate.mutate({ questionId: question._id, rating: value });
              }}
              className={cn(
                "h-11 min-w-11 flex-row items-center justify-center gap-1.5 rounded-full px-3",
                selected ? "bg-primary" : "bg-card active:bg-control"
              )}
            >
              <Icon as={icon} size={18} className={color} />
              {rated ? (
                <Text variant="secondary" className={cn("font-semibold text-foreground", color)}>
                  {count}
                </Text>
              ) : null}
            </HapticPressable>
          );
        })}
      </View>
    </Card>
  );
}

/** For old questions: how people rated it. Nothing when nobody did. */
export function RatingCounts({ rating }: { rating: QuestionDTO["rating"] }) {
  if (RATINGS.every(({ value }) => rating[value].length === 0)) return null;

  return (
    <Card
      size="section"
      className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-4"
    >
      <Text className="shrink text-subtle-foreground">How people rated it</Text>
      <View className="flex-row gap-4">
        {RATINGS.map(({ value, icon, label }) => (
          <View
            key={value}
            accessible
            accessibilityLabel={`${label}, ${rating[value].length}`}
            className="flex-row items-center gap-1.5"
          >
            <Icon as={icon} size={18} className="text-subtle-foreground" />
            <Text variant="secondary" className="font-semibold">
              {rating[value].length}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
