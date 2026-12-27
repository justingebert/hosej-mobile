import type { ReactNode } from "react";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import type { QuestionWithUserStateDTO, VoteResponseValue } from "@/lib/api/types/question";
import type { Voter } from "@/lib/question-state";
import { cn } from "@/lib/utils";

export type VotingProps = {
  question: QuestionWithUserStateDTO;
  draft: VoteResponseValue | undefined;
  onChange: (draft: VoteResponseValue) => void;
  /** What is typed as a missing answer, picked or not. */
  newAnswer: string;
  onNewAnswer: (text: string) => void;
  people: Voter[];
};

/** What is picked, and what changes when you tap one. */
export function usePicks({
  question,
  draft,
  onChange,
}: Pick<VotingProps, "question" | "draft" | "onChange">) {
  const picked = Array.isArray(draft) ? draft : [];
  return {
    isPicked: (value: string) => picked.includes(value),
    pick: (value: string) =>
      onChange(
        !question.multiSelect
          ? [value]
          : picked.includes(value)
            ? picked.filter((other) => other !== value)
            : [...picked, value]
      ),
  };
}

/** One answer to tap: black once it is picked. */
export function Answer({
  label,
  selected,
  several = false,
  onPress,
  onLongPress,
  className,
  width,
  children,
}: {
  label: string;
  selected: boolean;
  several?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  className?: string;
  width?: number;
  children: ReactNode;
}) {
  return (
    <HapticPressable
      role={several ? "checkbox" : "radio"}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      accessibilityActions={onLongPress ? [{ name: "longpress", label: "Show it big" }] : undefined}
      onAccessibilityAction={onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      className={cn(
        "rounded-[20px]",
        selected ? "bg-primary" : "bg-card active:bg-control",
        className
      )}
      style={{ borderCurve: "continuous", width }}
    >
      {children}
    </HapticPressable>
  );
}
