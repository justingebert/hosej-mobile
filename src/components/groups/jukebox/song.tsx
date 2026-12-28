import { Image } from "expo-image";
import { Music } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api/errors";

/** What a search hit and a song in the Jukebox have in common. */
export type SongInfo = { title: string; artist: string; coverImageUrl?: string };

/** A note stands in for a cover that is missing or doesn't load. */
function Cover({ uri, size }: { uri?: string; size: 56 | 112 }) {
  return (
    <View
      className="items-center justify-center overflow-hidden bg-control"
      style={{ width: size, height: size, borderRadius: size / 4 + 2, borderCurve: "continuous" }}
    >
      <Icon as={Music} size={size * 0.4} className="text-muted-foreground" />
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
    </View>
  );
}

/** One song in a list. All of it is one button. */
export function SongRow({
  song,
  label,
  onPress,
  children,
}: {
  song: SongInfo;
  /** What a screen reader says after title and artist. */
  label?: string;
  onPress: () => void;
  /** On the right: the score, or "Rate". */
  children?: ReactNode;
}) {
  return (
    <HapticPressable
      role="button"
      accessibilityLabel={[song.title, song.artist, label].filter(Boolean).join(", ")}
      onPress={onPress}
      className="min-h-[76px] flex-row items-center gap-3.5 rounded-[28px] bg-card py-2.5 pl-2.5 pr-3.5 active:bg-control"
      style={{ borderCurve: "continuous" }}
    >
      <Cover uri={song.coverImageUrl} size={56} />
      <View className="flex-1">
        <Text className="font-semibold" numberOfLines={3}>
          {song.title}
        </Text>
        <Text variant="secondary" className="text-muted-foreground" numberOfLines={2}>
          {song.artist}
        </Text>
      </View>
      {children}
    </HapticPressable>
  );
}

/** The top of every sheet about one song. */
export function SongHead({ song }: { song: SongInfo }) {
  return (
    <View className="flex-row items-center gap-[18px] pt-2">
      <Cover uri={song.coverImageUrl} size={112} />
      <View className="flex-1 gap-1">
        {/* Some titles name everyone who sings along. */}
        <Text variant={song.title.length > 40 ? "heading" : "question"} numberOfLines={5}>
          {song.title}
        </Text>
        <Text className="text-muted-foreground" numberOfLines={3}>
          {song.artist}
        </Text>
      </View>
    </View>
  );
}

/** Inside the sheet, because the usual message is hidden behind it. */
export function SheetError({
  title,
  already,
  error,
}: {
  title: string;
  /** Says that it was done before, for example when only the answer got lost. */
  already: string;
  error: unknown;
}) {
  const status = error instanceof ApiError ? error.status : null;
  return (
    <Text role="alert" accessibilityLiveRegion="polite" className="text-destructive">
      {status === 409
        ? already
        : `${title} ${status === 404 ? "This Jukebox is over." : "Check your connection and try again."}`}
    </Text>
  );
}
