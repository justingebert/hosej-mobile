import type { ReactNode } from "react";
import { View } from "react-native";
import { Card } from "@/components/ui/card";
import { CountBadge } from "@/components/ui/count-badge";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";

type HomeCardProps = {
  title: string;
  /** Next to the title. */
  tag?: ReactNode;
  /** In the top right corner: how many are in, or when it was. */
  corner?: ReactNode;
  /** How much is new. The card's label or its button has to say it, too. */
  news?: number;
  tone?: "plain" | "active";
  onPress?: () => void;
  /** False while there is a button inside: a screen reader then finds the parts one by one. */
  accessible?: boolean;
  accessibilityLabel?: string;
  className?: string;
  /** Rows with a fixed height, `HOME_ROWS`: the page must look the same whatever is in them. */
  children?: ReactNode;
};

/** Every card on a group's Home. No card changes its size or place when its state changes. */
export function HomeCard({
  title,
  tag,
  corner,
  news = 0,
  className,
  children,
  ...card
}: HomeCardProps) {
  return (
    <View className={className}>
      <Card size="small" className="grow gap-4 p-5" {...card}>
        <View className={HEADER}>
          <View className="shrink flex-row items-center gap-2">
            <Text variant="heading" numberOfLines={1} className="shrink">
              {title}
            </Text>
            {tag}
          </View>
          {corner}
        </View>
        {children}
      </Card>
      <CountBadge count={news} />
    </View>
  );
}

const HEADER = "min-h-9 flex-row items-center justify-between gap-3";

/** Minimum heights, so that all of them still grow with large text. */
export const HOME_ROWS = {
  /** Faces and a button, or two buttons. */
  question: "min-h-[112px] justify-between",
  /** A button, photos or a line of text. */
  photobooth: "min-h-[52px] justify-center",
  /** Photos, covers or the time left. A line of text comes below. */
  preview: "min-h-[52px] justify-center",
};

/** Sits in the corner of a card. */
export function HomeRing({ done, total, label }: { done: number; total: number; label: string }) {
  return <ProgressRing size={36} value={(done / total) * 100} label={label} />;
}

export function HomeCardSkeleton({
  ring = false,
  className,
  children,
}: {
  ring?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      size="small"
      className={`gap-4 p-5 ${className ?? ""}`}
      accessible
      accessibilityLabel="Loading"
    >
      <View className={HEADER}>
        <Skeleton className="h-5 w-[84px]" />
        {ring ? <View className="size-9 rounded-full border-[6px] border-control" /> : null}
      </View>
      {children}
    </Card>
  );
}
