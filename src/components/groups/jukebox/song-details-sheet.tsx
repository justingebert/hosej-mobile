import type { RefObject } from "react";
import { ScrollView, View } from "react-native";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Row, RowGroup } from "@/components/ui/row";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { GroupMemberDTO } from "@/lib/api/types/group";
import type { JukeboxSongDTO, JukeboxUserDTO } from "@/lib/api/types/jukebox";
import { personOf } from "@/lib/question-state";
import { cn } from "@/lib/utils";
import { SongLinks } from "./jukebox-song-links";
import { SongHead } from "./song";

/** Who added a song and what everyone gave. */
export function SongDetailsSheet({
  sheet,
  song,
  members,
  userId,
}: {
  sheet: RefObject<SheetHandle | null>;
  song: (JukeboxSongDTO & { score: number | null }) | null;
  members: GroupMemberDTO[];
  userId: string;
}) {
  const { height, fontScale } = usePageSize();
  // null: the server no longer knows the account.
  const person = (user: JukeboxUserDTO | null) =>
    personOf(
      { userId: user?._id ?? "unknown", username: user?.username ?? "", avatarUrl: user?.avatarUrl },
      members,
      userId
    );

  const addedBy = person(song?.submittedBy ?? null);
  // A sheet that scrolls needs a height, the others are as tall as their content.
  const rowHeight = Math.max(54, 22 * Math.min(fontScale, 2) + 16);
  const maxHeight = height * 0.82;
  const scrolls = 330 * Math.min(fontScale, 1.3) + (song?.ratings.length ?? 0) * rowHeight > maxHeight;

  return (
    <Sheet ref={sheet} height={scrolls ? maxHeight : undefined}>
      {song ? (
        <>
          <ScrollView className={cn(scrolls && "flex-1")} scrollEnabled={scrolls}>
            <View className="gap-[18px]">
              <SongHead song={song} />
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-2.5">
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <UserAvatar {...addedBy} size={34} />
                  </View>
                  <Text className="shrink">
                    <Text className="font-semibold">{addedBy.label}</Text> added this
                  </Text>
                </View>
                {song.score === null ? null : (
                  <View className="flex-row items-center gap-3">
                    <Text
                      accessible={false}
                      className="text-[38px] font-bold leading-[44px] tracking-[-1.3px]"
                      maxFontSizeMultiplier={1.3}
                    >
                      {song.score}
                    </Text>
                    <ProgressRing size={34} value={song.score} label={`${song.score} of 100`} />
                  </View>
                )}
              </View>
              <SongLinks song={song} />
              {song.ratings.length > 0 ? (
                <RowGroup>
                  {song.ratings.map(({ userId: user, rating }, index) => {
                    const by = person(user);
                    return (
                      <View key={index} accessible accessibilityLabel={`${by.label}, ${rating}`}>
                        <Row label={by.label} left={<UserAvatar {...by} size={34} />}>
                          <Text className="font-semibold">{rating}</Text>
                        </Row>
                      </View>
                    );
                  })}
                </RowGroup>
              ) : (
                <Text className="text-subtle-foreground">Nobody has rated this yet</Text>
              )}
            </View>
          </ScrollView>
          <Button size="lg" variant="secondary" onPress={() => sheet.current?.dismiss()}>
            <Text>Done</Text>
          </Button>
        </>
      ) : null}
    </Sheet>
  );
}
