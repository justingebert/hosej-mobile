import { View } from "react-native";
import { Text } from "@/components/ui/text";
import type { RallyDTO } from "@/lib/api/types/rally";
import { deriveSubmissionWindow, photosLine, timeLeftShare } from "@/lib/rally-state";
import { cn } from "@/lib/utils";

/** While photos come in: how much time is left. `small` is for the card on Home. */
export function TimeLeft({ rally, small = false }: { rally: RallyDTO; small?: boolean }) {
  const share = timeLeftShare(rally);
  if (share === null) return null;

  return (
    <View className="gap-2">
      <View className={cn("overflow-hidden rounded-full bg-track", small ? "h-1.5" : "h-2.5")}>
        <View className="h-full rounded-full bg-foreground" style={{ width: `${share * 100}%` }} />
      </View>
      {small ? (
        <Text variant="secondary">{deriveSubmissionWindow(rally)}</Text>
      ) : (
        <View className="flex-row flex-wrap justify-between gap-x-3">
          <Text className="font-semibold">{deriveSubmissionWindow(rally)}</Text>
          <Text className="text-subtle-foreground">{photosLine(rally.submissions.length)}</Text>
        </View>
      )}
    </View>
  );
}
