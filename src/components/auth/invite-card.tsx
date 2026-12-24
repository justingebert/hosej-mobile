import { View } from "react-native";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import type { InvitePreviewDTO } from "@/lib/api/types/group";
import { alreadyInText } from "@/lib/invite";

/** The group behind an invite. It fills the page above the buttons. */
export function InviteCard({ group }: { group: InvitePreviewDTO | undefined }) {
  return (
    <Card tone="active" className="min-h-[280px] grow justify-between gap-6 px-6 pb-6">
      <Text variant="heading" role="none" className="font-semibold">
        You’re invited to
      </Text>
      {group ? (
        <View>
          <Text
            role="heading"
            className="text-[72px] font-bold leading-[74px] tracking-[-3.6px]"
            maxFontSizeMultiplier={1.1}
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            {group.name}
          </Text>
          <Text className="mt-1.5 text-muted-foreground">{alreadyInText(group.memberCount)}</Text>
        </View>
      ) : (
        <View accessible accessibilityLabel="Loading">
          <Skeleton className="h-[54px] w-[200px]" />
          <Skeleton className="mb-1 mt-4 h-4 w-[160px]" />
        </View>
      )}
    </Card>
  );
}
