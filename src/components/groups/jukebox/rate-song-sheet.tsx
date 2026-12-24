import type { RefObject } from "react";
import { ScrollView, View } from "react-native";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { Button } from "@/components/ui/button";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Text } from "@/components/ui/text";
import { useRateSong } from "@/lib/api/jukebox";
import { MAX_SONG_RATING, MIN_SONG_RATING, type JukeboxSongDTO } from "@/lib/api/types/jukebox";
import { cn } from "@/lib/utils";
import { SongLinks } from "./jukebox-song-links";
import { SheetError, SongHead } from "./song";

type Props = {
  groupId: string;
  jukeboxId: string;
  /** Missing until the slider has been touched. */
  rating?: number;
  onChange: (rating: number) => void;
  onRated: (songId: string, rating: number) => void;
  onFailed: () => void;
};

export function RateSongSheet({
  sheet,
  song,
  ...props
}: Props & { sheet: RefObject<SheetHandle | null>; song: JukeboxSongDTO | null }) {
  const { height, fontScale } = usePageSize();
  // A sheet that scrolls needs a height, the others are as tall as their content.
  const scrolls = fontScale > 1.3 || height < 700;

  return (
    <Sheet ref={sheet} height={scrolls ? height * 0.82 : undefined}>
      {/* The key: a rating still on its way must not close the sheet of the next song. */}
      {song ? <RateSong key={song._id} song={song} scrolls={scrolls} {...props} /> : null}
    </Sheet>
  );
}

function RateSong({
  groupId,
  jukeboxId,
  song,
  scrolls,
  rating,
  onChange,
  onRated,
  onFailed,
}: Props & { song: JukeboxSongDTO; scrolls: boolean }) {
  const rate = useRateSong(groupId, jukeboxId);

  const submit = () => {
    if (!rating) return;
    rate.mutate(
      { songId: song._id, rating },
      { onSuccess: () => onRated(song._id, rating), onError: onFailed }
    );
  };

  return (
    <>
      <ScrollView className={cn(scrolls && "flex-1")} scrollEnabled={scrolls}>
        <View className="gap-4">
          <SongHead song={song} />
          <SongLinks song={song} />
        </View>
      </ScrollView>

      <View className="h-[168px] items-center justify-center">
        {rating ? (
          <Text
            className="px-3 text-[128px] font-bold leading-[140px] tracking-[-7px]"
            maxFontSizeMultiplier={1}
          >
            {rating}
          </Text>
        ) : (
          <Text className="text-subtle-foreground">Move the slider</Text>
        )}
      </View>

      <Slider
        label="Rating from 1 to 100"
        valueLabel={rating ? String(rating) : "No number yet"}
        min={MIN_SONG_RATING}
        max={MAX_SONG_RATING}
        // In the middle until you touch it: every number then takes a move.
        value={rating ?? 50.5}
        onValueChange={(value) => {
          const next = Math.round(value);
          if (next !== rating) onChange(next);
        }}
      />

      {rate.isError ? (
        <SheetError
          title="Couldn’t send your rating."
          already="You’ve already rated this song."
          error={rate.error}
        />
      ) : null}
      <Button size="lg" className="mt-2" disabled={!rating || rate.isPending} onPress={submit}>
        <Text>
          {rate.isPending ? "Sending your rating" : rating ? `Rate it ${rating}` : "Pick a number"}
        </Text>
      </Button>
    </>
  );
}
