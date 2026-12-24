import type { RefObject } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { toAddSongInput, useAddSong } from "@/lib/api/jukebox";
import type { SpotifyTrackDTO } from "@/lib/api/types/jukebox";
import { SheetError, SongHead } from "./song";

export function AddSongSheet({
  sheet,
  groupId,
  jukeboxId,
  track,
  onAdded,
  onFailed,
}: {
  sheet: RefObject<SheetHandle | null>;
  groupId: string;
  jukeboxId: string;
  track: SpotifyTrackDTO | null;
  onAdded: () => void;
  onFailed: () => void;
}) {
  const add = useAddSong(groupId, jukeboxId);
  const failed = add.isError && add.variables.spotifyTrackId === track?.id;

  const submit = () => {
    if (!track) return;
    add.mutate(toAddSongInput(track), { onSuccess: onAdded, onError: onFailed });
  };

  return (
    <Sheet ref={sheet}>
      {track ? (
        <>
          <SongHead song={toAddSongInput(track)} />
          {failed ? (
            <SheetError
              title="Couldn’t add your song."
              already="You’ve already added a song."
              error={add.error}
            />
          ) : null}
          <View className="gap-2 pt-2">
            <Button size="lg" disabled={add.isPending} onPress={submit}>
              <Text>{add.isPending ? "Adding your song" : "Add this song"}</Text>
            </Button>
            <Button size="lg" variant="secondary" onPress={() => sheet.current?.dismiss()}>
              <Text>Pick another one</Text>
            </Button>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}
