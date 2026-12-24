import { Linking, View } from "react-native";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";
import type { JukeboxSongDTO } from "@/lib/api/types/jukebox";

export function SongLinks({ song }: { song: JukeboxSongDTO }) {
  const term = encodeURIComponent(`${song.title} ${song.artist}`);

  const links = [
    { label: "Spotify", url: `https://open.spotify.com/track/${song.spotifyTrackId}` },
    { label: "Apple Music", url: `https://music.apple.com/de/search?term=${term}` },
    { label: "YouTube", url: `https://www.youtube.com/results?search_query=${term}` },
  ];

  return (
    <View className="flex-row flex-wrap gap-2">
      {links.map(({ label, url }) => (
        <HapticPressable
          key={label}
          haptic="light"
          role="link"
          accessibilityLabel={`Listen on ${label}`}
          onPress={() => Linking.openURL(url)}
          className="min-h-11 grow items-center justify-center rounded-full bg-card px-3 active:bg-control"
        >
          <Text variant="secondary" className="font-semibold text-foreground">
            {label}
          </Text>
        </HapticPressable>
      ))}
    </View>
  );
}
