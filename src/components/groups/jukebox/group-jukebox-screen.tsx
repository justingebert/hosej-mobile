import { useCallback, useRef, useState } from "react";
import { Platform, View, type ScrollViewInstance } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { ChatComposer, ChatMessages } from "@/components/chat/chat";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import type { SheetHandle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useMarkFeatureSeen } from "@/lib/api/activity";
import { useGroup } from "@/lib/api/groups";
import { useActiveJukeboxes } from "@/lib/api/jukebox";
import type { JukeboxDTO, JukeboxSongDTO, SpotifyTrackDTO } from "@/lib/api/types/jukebox";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { firstToOpen, inOrder, nextJukebox, openingDay, songLists } from "@/lib/jukebox-state";
import { textLines } from "@/lib/question-state";
import { AddSongSheet } from "./add-song-sheet";
import { JukeboxSearch, NO_SEARCH, SongRowsSkeleton } from "./jukebox-search";
import { JukeboxSongList, type RatedSong } from "./jukebox-song-list";
import { RateSongSheet } from "./rate-song-sheet";
import { SongDetailsSheet } from "./song-details-sheet";

/** First add your song, then rate the others, see the favourites and chat. */
export function GroupJukeboxScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const scrollRef = useRef<ScrollViewInstance>(null);
  useMarkFeatureSeen(groupId, "jukebox");

  const active = useActiveJukeboxes(groupId);
  const group = useGroup(groupId);
  const { refreshing, refresh } = useRefresh(groupId);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Lives here so that it survives a reload and a look at another Jukebox.
  const [search, setSearch] = useState(NO_SEARCH);
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  // Done, even if the list couldn't be loaded again since.
  const [addedTo, setAddedTo] = useState<string[]>([]);
  const [sent, setSent] = useState<Record<string, number>>({});

  // What the sheets are about. They keep it while they close.
  const addSheet = useRef<SheetHandle>(null);
  const rateSheet = useRef<SheetHandle>(null);
  const detailsSheet = useRef<SheetHandle>(null);
  const [track, setTrack] = useState<SpotifyTrackDTO | null>(null);
  const [songToRate, setSongToRate] = useState<JukeboxSongDTO | null>(null);
  const [openSong, setOpenSong] = useState<RatedSong | null>(null);

  const showLatest = useCallback(() => {
    // Let the page get shorter above the keyboard before scrolling.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, []);

  const jukeboxes = inOrder(active.data ?? []);
  const jukebox = jukeboxes.find(({ _id }) => _id === selectedId) ?? firstToOpen(jukeboxes);
  // Hold on to it, or the page would jump to another one after the last rating.
  if (jukebox && jukebox._id !== selectedId) setSelectedId(jukebox._id);

  if (active.isPending || group.isPending || active.isLoadingError || group.isLoadingError || !jukebox) {
    return (
      <Screen fill onRefresh={refresh} refreshing={refreshing}>
        {active.isPending || group.isPending ? (
          <JukeboxSkeleton />
        ) : active.isLoadingError || group.isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the Jukebox"
            error={active.error ?? group.error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : (
          <NoneRunning days={group.data.features.jukebox.settings.activationDays} />
        )}
      </Screen>
    );
  }

  const id = jukebox._id;
  const isIn = jukebox.userHasSubmitted || addedTo.includes(id);
  const { toRate, rated } = songLists(jukebox.songs, sent, {
    _id: userId,
    username: user?.username ?? "",
  });
  const chat = isIn ? jukebox.chat : undefined;

  return (
    <View className="flex-1 bg-background">
      <Screen
        ref={scrollRef}
        onRefresh={refresh}
        refreshing={refreshing}
        contentContainerClassName={chat ? "gap-2.5 px-4 pb-3.5 pt-3.5" : undefined}
      >
        {jukeboxes.length > 1 ? (
          <JukeboxSwitch jukeboxes={jukeboxes} value={id} onChange={setSelectedId} />
        ) : null}

        {isIn ? (
          <JukeboxSongList
            toRate={toRate}
            rated={rated}
            onlyMine={jukebox.songs.every((song) => song.submittedBy?._id === userId)}
            onRate={(song) => {
              setSongToRate(song);
              rateSheet.current?.present();
            }}
            onOpen={(song) => {
              setOpenSong(song);
              detailsSheet.current?.present();
            }}
          />
        ) : (
          <JukeboxSearch
            groupId={groupId}
            search={search}
            onChange={setSearch}
            onPick={(next) => {
              setTrack(next);
              addSheet.current?.present();
            }}
          />
        )}

        {chat ? (
          <View className="mt-1.5">
            <ChatMessages key={chat} groupId={groupId} chatId={chat} onShowLatest={showLatest} />
          </View>
        ) : null}
      </Screen>

      {chat ? (
        <ChatComposer key={chat} groupId={groupId} chatId={chat} onShowLatest={showLatest} />
      ) : (
        <KeyboardSpace />
      )}

      <AddSongSheet
        sheet={addSheet}
        groupId={groupId}
        jukeboxId={id}
        track={track}
        onAdded={() => {
          addSheet.current?.dismiss();
          setAddedTo((ids) => [...ids, id]);
          setSearch(NO_SEARCH);
          scrollRef.current?.scrollTo({ y: 0, animated: false });
        }}
        // It may be last month's Jukebox by now, or your song is already in.
        onFailed={() => void active.refetch()}
      />
      <RateSongSheet
        sheet={rateSheet}
        groupId={groupId}
        jukeboxId={id}
        song={songToRate}
        rating={songToRate ? drafts[songToRate._id] : undefined}
        onChange={(rating) => {
          if (songToRate) setDrafts((all) => ({ ...all, [songToRate._id]: rating }));
        }}
        onRated={(songId, rating) => {
          setSent((all) => ({ ...all, [songId]: rating }));
          rateSheet.current?.dismiss();
        }}
        onFailed={() => void active.refetch()}
      />
      <SongDetailsSheet
        sheet={detailsSheet}
        song={openSong}
        members={group.data.members}
        userId={userId}
      />
    </View>
  );
}

/** Next to each other when the names fit, below each other when they don't. */
function JukeboxSwitch({
  jukeboxes,
  value,
  onChange,
}: {
  jukeboxes: JukeboxDTO[];
  value: string;
  onChange: (id: string) => void;
}) {
  const { width, fontScale } = usePageSize();
  const options = jukeboxes.map(({ _id, title }, index) => ({
    label: title?.trim() || `Jukebox ${index + 1}`,
    value: _id,
  }));

  // Android's have a check mark and grow with the phone's text size.
  const [size, padding] = Platform.OS === "android" ? [14 * fontScale, 52] : [14, 20];
  const room = width / options.length - padding;
  if (options.every(({ label }) => textLines(label, size, room) === 1)) {
    return <Segmented stretch options={options} value={value} onChange={onChange} />;
  }

  return (
    <View className="mb-1 flex-row flex-wrap gap-2">
      {options.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

function NoneRunning({ days }: { days: number[] }) {
  const now = new Date();
  const next = nextJukebox(days, now);

  return (
    <Card className="grow">
      <Text variant="headline" className="px-1">
        {next ? `Next one ${openingDay(next, now)}` : "No Jukebox right now"}
      </Text>
      <Text className="mt-auto px-1 pb-1 pt-6 text-muted-foreground">
        {next
          ? "A new Jukebox opens by itself. Then everyone adds a song."
          : "No day is picked in the group settings, so none will open."}
      </Text>
    </Card>
  );
}

/** The page ends above the keyboard, so every search result can be reached. */
function KeyboardSpace() {
  const { height } = useReanimatedKeyboardAnimation();
  // `height` goes from 0 to minus the keyboard's height.
  const style = useAnimatedStyle(() => ({ height: -height.value }));
  return <Animated.View style={style} />;
}

function JukeboxSkeleton() {
  return (
    <View className="gap-2.5 pt-1">
      <Skeleton className="mb-1.5 h-7 w-2/5" />
      <SongRowsSkeleton />
    </View>
  );
}
