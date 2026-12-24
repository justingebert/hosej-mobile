import { Search, X } from "lucide-react-native";
import { useRef } from "react";
import { Keyboard, View, type TextInputInstance } from "react-native";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { toAddSongInput, useTrackSearch } from "@/lib/api/jukebox";
import type { SpotifyTrackDTO } from "@/lib/api/types/jukebox";
import { SongRow } from "./song";

/** What is in the field, and what was searched for last. */
export type SongSearch = { text: string; query: string };
export const NO_SEARCH: SongSearch = { text: "", query: "" };

export function JukeboxSearch({
  groupId,
  search: { text, query },
  onChange,
  onPick,
}: {
  groupId: string;
  search: SongSearch;
  onChange: (search: SongSearch) => void;
  onPick: (track: SpotifyTrackDTO) => void;
}) {
  const field = useRef<TextInputInstance>(null);
  const { data: tracks, isPending, isLoadingError, refetch } = useTrackSearch(groupId, query);

  return (
    <>
      <View className="gap-1.5 px-1 pb-1.5">
        <Text variant="question">Add your song</Text>
        <Text className="text-subtle-foreground">You’ll hear everyone else’s once yours is in.</Text>
      </View>

      <Field
        ref={field}
        value={text}
        onChangeText={(next) => onChange({ text: next, query })}
        onSubmitEditing={() => {
          if (text.trim()) onChange({ text, query: text.trim() });
        }}
        placeholder="Search for a song"
        returnKeyType="search"
        autoCorrect={false}
        className="pl-4 pr-1"
        left={<Icon as={Search} size={20} strokeWidth={2.2} className="text-muted-foreground" />}
        right={
          text ? (
            <HapticPressable
              role="button"
              accessibilityLabel="Clear search"
              onPress={() => {
                onChange(NO_SEARCH);
                field.current?.focus();
              }}
              className="size-11 items-center justify-center active:opacity-50"
            >
              <Icon as={X} size={18} strokeWidth={2.4} className="text-muted-foreground" />
            </HapticPressable>
          ) : null
        }
      />

      {/* The field stays usable whatever happens here. */}
      {query.length === 0 ? null : isPending ? (
        <SongRowsSkeleton />
      ) : isLoadingError ? (
        <Button variant="link" size="sm" onPress={() => refetch()} className="self-start px-1">
          <Text>Couldn’t search · Try again</Text>
        </Button>
      ) : tracks.length === 0 ? (
        <Text className="px-1 py-2 text-subtle-foreground">No songs found for “{query}”</Text>
      ) : (
        <View className="gap-2">
          {tracks.map((track) => (
            <SongRow
              key={track.id}
              song={toAddSongInput(track)}
              onPress={() => {
                Keyboard.dismiss();
                onPick(track);
              }}
            />
          ))}
        </View>
      )}
    </>
  );
}

export function SongRowsSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="gap-2.5">
      {[0, 1, 2, 3].map((index) => (
        <View
          key={index}
          className="min-h-[76px] flex-row items-center gap-3.5 rounded-[26px] bg-card p-2.5"
        >
          <Skeleton className="size-14 rounded-[16px]" />
          <View className="flex-1 gap-2.5">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3.5 w-2/5" />
          </View>
        </View>
      ))}
    </View>
  );
}
