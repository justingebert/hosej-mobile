import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import { CHRISTMAS, SnowCap } from "@/components/groups/christmas";
import { Pictures } from "@/components/groups/pictures";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountBadge } from "@/components/ui/count-badge";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import type { GroupMemberDTO } from "@/lib/api/types/group";
import type { PhotoboothDTO } from "@/lib/api/types/photobooth";
import {
  countIn,
  isNewFeature,
  isOpenNow,
  needsYou,
  photosInOrder,
  startedLabel,
} from "@/lib/photobooth-state";

/** On Home, right below the question: open and yours is missing, or the latest one. */
export function PhotoboothCard({
  groupId,
  photobooth,
  members,
  userId,
  news,
}: {
  groupId: string;
  /** Undefined when it failed to load, null before a group's first one. */
  photobooth: PhotoboothDTO | null | undefined;
  members: GroupMemberDTO[];
  userId: string;
  news: number;
}) {
  const router = useRouter();
  const open = () => router.push(`/groups/${groupId}/photobooth` as Href);

  const todo = !!photobooth && needsYou(photobooth, userId);
  const showsRing = !!photobooth && isOpenNow(photobooth);
  const done = photobooth ? countIn(photobooth, members) : 0;
  const line = photobooth
    ? !todo && startedLabel(photobooth.startedAt)
    : photobooth === null && "The first one comes at a surprise time.";

  return (
    <View>
      <Card
        tone={todo ? "active" : "plain"}
        size="small"
        className="gap-3"
        // While the button is there, a screen reader finds the texts and the button one by one.
        accessible={!todo}
        accessibilityLabel={["Photobooth", news > 0 && `${news} new`, line]
          .filter(Boolean)
          .join(", ")}
        onPress={open}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="shrink gap-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text variant="heading">Photobooth</Text>
              {isNewFeature() ? <NewTag /> : null}
            </View>
            {line ? <Text className="text-muted-foreground">{line}</Text> : null}
          </View>
          {showsRing && members.length > 0 ? (
            // Clear of the count on the corner.
            <View className="mr-2 mt-2">
              <ProgressRing
                size={36}
                value={(done / members.length) * 100}
                label={`${done} of ${members.length} photos are in`}
              />
            </View>
          ) : null}
        </View>

        {todo ? (
          <Button
            size="lg"
            accessibilityLabel={news > 0 ? `Take your photo, ${news} new` : "Take your photo"}
            onPress={open}
          >
            <Text>Take your photo</Text>
          </Button>
        ) : photobooth?.photos ? (
          <Pictures
            max={7}
            pictures={photosInOrder(photobooth.photos, userId).map(({ _id, backUrl }) => ({
              uri: backUrl,
              cacheKey: _id,
            }))}
          />
        ) : null}
        {CHRISTMAS ? <SnowCap seed={9} depth={0.7} /> : null}
      </Card>
      <CountBadge count={news} />
    </View>
  );
}

function NewTag() {
  return (
    <View className="rounded-full bg-badge px-2 py-0.5">
      <Text className="text-[13px] font-bold leading-[18px] text-badge-foreground">New</Text>
    </View>
  );
}

export function PhotoboothCardSkeleton() {
  return (
    <Card size="small" className="min-h-[84px] gap-3" accessible accessibilityLabel="Loading">
      <Skeleton className="mt-1 h-5 w-[130px]" />
      <Skeleton className="h-4 w-[100px]" />
    </Card>
  );
}
