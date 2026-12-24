import { View } from "react-native";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Text } from "@/components/ui/text";
import type { JukeboxSongDTO } from "@/lib/api/types/jukebox";
import { SongRow } from "./song";

export type RatedSong = JukeboxSongDTO & { score: number | null };

/** What is still to rate, and below it the others with the best first. */
export function JukeboxSongList({
  toRate,
  rated,
  onlyMine,
  onRate,
  onOpen,
}: {
  toRate: JukeboxSongDTO[];
  rated: RatedSong[];
  /** Nobody else has added a song yet. */
  onlyMine: boolean;
  onRate: (song: JukeboxSongDTO) => void;
  onOpen: (song: RatedSong) => void;
}) {
  return (
    <>
      {toRate.length > 0 ? (
        <>
          <Text variant="heading" className="mt-2.5">
            {toRate.length} to rate
          </Text>
          {toRate.map((song) => (
            <SongRow key={song._id} song={song} label="Rate" onPress={() => onRate(song)}>
              <View className="min-h-10 justify-center rounded-full bg-primary px-[18px]">
                <Text
                  className="font-semibold text-primary-foreground"
                  maxFontSizeMultiplier={1.3}
                >
                  Rate
                </Text>
              </View>
            </SongRow>
          ))}
        </>
      ) : null}

      {rated.length > 0 ? (
        <View className="mt-2.5 gap-0.5">
          <Text variant="heading">
            {onlyMine ? "Your song is in" : "Your group’s favourites"}
          </Text>
          {onlyMine ? (
            <Text className="text-subtle-foreground">Nobody else has added one yet.</Text>
          ) : null}
        </View>
      ) : null}
      {rated.map((song) => (
        <SongRow
          key={song._id}
          song={song}
          label={song.score === null ? "Not rated yet" : `${song.score} of 100`}
          onPress={() => onOpen(song)}
        >
          {song.score === null ? (
            onlyMine ? null : (
              <Text variant="secondary" className="text-muted-foreground" maxFontSizeMultiplier={1.3}>
                Not rated
              </Text>
            )
          ) : (
            <View className="flex-row items-center gap-2.5 pr-1">
              <Text variant="heading" role="none">
                {song.score}
              </Text>
              <ProgressRing size={26} value={song.score} label="" />
            </View>
          )}
        </SongRow>
      ))}
    </>
  );
}
