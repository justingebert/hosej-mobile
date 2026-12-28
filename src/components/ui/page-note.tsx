import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** For a page with nothing on it, or that failed: straight on the page, in the middle. */
export function PageNote({
  title,
  line,
  className,
  children,
}: {
  title: string;
  line?: string;
  className?: string;
  /** A small button, when it belongs to the text. */
  children?: ReactNode;
}) {
  return (
    <View className={cn("grow items-center justify-center gap-2 px-6 py-10", className)}>
      <Text variant="question" className="text-center">
        {title}
      </Text>
      {line ? <Text className="text-center text-subtle-foreground">{line}</Text> : null}
      {children}
    </View>
  );
}
