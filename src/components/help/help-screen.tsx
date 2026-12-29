import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { clearOnboardingSeen } from "@/lib/onboarding";
import { toastSuccess } from "@/lib/toast";
import { cn } from "@/lib/utils";

/** What the intro leaves out. */
const QUESTIONS = [
  {
    question: "How do I get points?",
    answer: "You get 1 point for every vote and every Photobooth photo, 2 for a photo in a Rally and 3 for writing a question or starting a Rally. The trophy at the top of a group shows who has the most, and how many days in a row everyone has been there.",
  },
  {
    question: "Can the others see what I voted?",
    answer: "Yes, once they have voted themselves. Vote details shows who picked what.",
  },
  {
    question: "Can I change my vote?",
    answer: "No, votes stay.",
  },
  {
    question: "Where are the old questions?",
    answer: "In History, with their results and chat. You can search them, and filter by kind or by who wrote them.",
  },
  {
    question: "What if my answer is missing?",
    answer: "Type it into the last field of the question. Whoever wrote the question can turn that off.",
  },
  {
    question: "What does Stats show?",
    answer: "How long your group has been going, who writes the questions, and how many are left.",
  },
  {
    question: "How do I report something?",
    answer: "Hold a message to report it. For a photo or a person, use the three dots.",
  },
];

export function HelpScreen() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Screen contentContainerClassName="gap-4 px-5 pb-10 pt-3.5">
      <View className="overflow-hidden rounded-[28px] bg-card" style={{ borderCurve: "continuous" }}>
        {QUESTIONS.map(({ question, answer }, index) => (
          <HapticPressable
            key={question}
            role="button"
            accessibilityLabel={question}
            accessibilityState={{ expanded: open === index }}
            onPress={() => setOpen(open === index ? null : index)}
            className="pl-5"
          >
            <View className={cn("mr-5 gap-1.5 py-[17px]", index > 0 && "border-t border-fill")}>
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 font-semibold">{question}</Text>
                <Icon
                  as={open === index ? ChevronUp : ChevronDown}
                  size={18}
                  strokeWidth={2.4}
                  className="text-subtle-foreground"
                />
              </View>
              {open === index ? <Text className="pr-6 text-muted-foreground">{answer}</Text> : null}
            </View>
          </HapticPressable>
        ))}
      </View>

      {__DEV__ ? (
        <Button
          variant="secondary"
          onPress={() =>
            void clearOnboardingSeen().then(() =>
              toastSuccess("The intro is unseen again", "Reload the app and it opens by itself")
            )
          }
        >
          <Text>Forget the intro (dev)</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
