import type { RefObject } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Text } from "@/components/ui/text";
import { useRateSong } from "@/lib/api/jukebox";
import { MAX_SONG_RATING, MIN_SONG_RATING, type JukeboxSongDTO } from "@/lib/api/types/jukebox";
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
  return (
    // The key: a rating still on its way must not close the sheet of the next song.
    <Sheet ref={sheet}>{song ? <RateSong key={song._id} song={song} {...props} /> : null}</Sheet>
  );
}

function RateSong({
  groupId,
  jukeboxId,
  song,
  rating,
  onChange,
  onRated,
  onFailed,
}: Props & { song: JukeboxSongDTO }) {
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
      <SongHead song={song} />
      <SongLinks song={song} />

      <View>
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
          min={MIN_SONG_RATING}
          max={MAX_SONG_RATING}
          // In the middle until you touch it: every number then takes a move.
          value={rating ?? 50.5}
          onValueChange={(value) => {
            const next = Math.round(value);
            if (next !== rating) onChange(next);
          }}
        />
      </View>

      {rate.isError ? <SheetError title="Couldn’t send your rating." error={rate.error} /> : null}
      <Button size="lg" className="mt-2" disabled={!rating || rate.isPending} onPress={submit}>
        <Text>
          {rate.isPending ? "Sending your rating" : rating ? `Rate it ${rating}` : "Pick a number"}
        </Text>
      </Button>
    </>
  );
}
