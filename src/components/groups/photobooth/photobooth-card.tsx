import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import {
  HOME_ROWS,
  HomeCard,
  HomeCardSkeleton,
  HomeRing,
} from "@/components/groups/home-card";
import { Pictures } from "@/components/groups/pictures";
import { Button } from "@/components/ui/button";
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
  const when = photobooth ? startedLabel(photobooth.startedAt) : null;
  const pictures = photosInOrder(photobooth?.photos ?? [], userId).map(({ _id, backUrl }) => ({
    uri: backUrl,
    cacheKey: _id,
  }));
  const line = photobooth === null ? "The first one comes at a surprise time." : null;

  return (
    <HomeCard
      title="Photobooth"
      tag={isNewFeature() ? <NewTag /> : null}
      tone={todo ? "active" : "plain"}
      news={news}
      corner={
        photobooth && isOpenNow(photobooth) && members.length > 0 ? (
          <HomeRing
            done={countIn(photobooth, members)}
            total={members.length}
            label={`${countIn(photobooth, members)} of ${members.length} photos are in`}
          />
        ) : when ? (
          <Text variant="secondary">{when}</Text>
        ) : null
      }
      // While the button is there, a screen reader finds the texts and the button one by one.
      accessible={!todo}
      accessibilityLabel={["Photobooth", news > 0 && `${news} new`, when, line]
        .filter(Boolean)
        .join(", ")}
      onPress={open}
    >
      <View className={HOME_ROWS.photobooth}>
        {todo ? (
          <Button
            size="lg"
            accessibilityLabel={news > 0 ? `Take your photo, ${news} new` : "Take your photo"}
            onPress={open}
          >
            <Text>Take your photo</Text>
          </Button>
        ) : line ? (
          <Text variant="secondary">{line}</Text>
        ) : (
          <Pictures max={7} pictures={pictures} />
        )}
      </View>
    </HomeCard>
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
    <HomeCardSkeleton ring>
      <View className={HOME_ROWS.photobooth}>
        <Skeleton className="h-4 w-[180px]" />
      </View>
    </HomeCardSkeleton>
  );
}
