import type { ReactNode } from "react";
import { View } from "react-native";
import { cn } from "@/lib/utils";

/** A grey row that is filled up to `percent`. Read out as one line. */
export function FillRow({
  percent,
  label,
  className,
  children,
}: {
  percent: number;
  /** Read out instead of the texts inside. */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      className={cn("flex-row items-center gap-3 overflow-hidden bg-card", className)}
      style={{ borderCurve: "continuous" }}
    >
      {/* Its own layer: a width in percent would leave out the row's padding. */}
      <View className="absolute inset-0">
        <View className="h-full bg-fill" style={{ width: `${percent}%` }} />
      </View>
      {children}
    </View>
  );
}
