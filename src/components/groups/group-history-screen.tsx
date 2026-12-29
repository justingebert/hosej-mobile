import { type Href, useRouter } from "expo-router";
import { Camera, ListFilter, Search, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GroupHistoryFilterSheet,
  HISTORY_KIND_NAMES,
  NO_FILTER,
} from "@/components/groups/group-history-filter-sheet";
import { Pictures } from "@/components/groups/pictures";
import { TabKeyboardSpace } from "@/components/groups/tab-keyboard-space";
import { Button } from "@/components/ui/button";
import { CardColors } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { ErrorCard } from "@/components/ui/error-card";
import { Field } from "@/components/ui/field";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { PageNote } from "@/components/ui/page-note";
import type { SheetHandle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { StyledImage } from "@/components/ui/styled-image";
import { Text } from "@/components/ui/text";
import { UserAvatar, type Person } from "@/components/ui/user-avatar";
import { useGroup } from "@/lib/api/groups";
import { useGroupHistory } from "@/lib/api/history";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { historyRows, nothingFound, type HistoryRow } from "@/lib/history";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { cn } from "@/lib/utils";

export function GroupHistoryScreen() {
  const groupId = useGroupId();
  const router = useRouter();
  const { user } = useAuth();
  const { bottom } = useSafeAreaInsets();
  const filterSheet = useRef<Pick<SheetHandle, "present">>(null);

  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput.trim());
  const [filter, setFilter] = useState(NO_FILTER);
  const filterCount = filter.kinds.length + filter.people.length;

  // Only for the filter. Without the group you can still filter by kind.
  const { data: group } = useGroup(groupId);
  const people: Person[] = (group?.members ?? [])
    .map(({ user: id, name, avatarUrl }) =>
      id === user?.id ? { id, name: "You", avatarUrl } : { id, name, avatarUrl }
    )
    .sort((a, b) => Number(b.name === "You") - Number(a.name === "You"));

  const {
    data,
    error,
    isLoadingError,
    isPending,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useGroupHistory(groupId, {
    search: search || undefined,
    kinds: filter.kinds,
    writtenBy: filter.people,
  });
  const pull = usePullToRefresh(refetch);
  const rows = historyRows(data?.pages.flatMap((page) => page.entries) ?? [], new Date());

  const nothing = nothingFound(search, filterCount);
  const isNew = data !== undefined && rows.length === 0 && !nothing && !searchInput;

  const clearAll = () => {
    setSearchInput("");
    setFilter(NO_FILTER);
  };

  return (
    <View className="flex-1 bg-background">
      {/* Above the list, not in it: the field would lose the cursor with every new result. */}
      {isNew ? null : (
        <View className="gap-2.5 pb-2.5 pt-3.5">
          <View className="flex-row gap-2 px-5">
            <Field
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Search"
              maxLength={200}
              returnKeyType="search"
              className="flex-1 px-4"
              left={<Icon as={Search} size={20} className="text-muted-foreground" />}
              right={
                searchInput ? (
                  <HapticPressable
                    role="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setSearchInput("")}
                    className="-mr-3 size-11 items-center justify-center active:opacity-50"
                  >
                    <Icon as={X} size={18} strokeWidth={2.4} className="text-muted-foreground" />
                  </HapticPressable>
                ) : undefined
              }
            />
            <HapticPressable
              role="button"
              accessibilityLabel={filterCount > 0 ? `Filter, ${filterCount} on` : "Filter"}
              onPress={() => filterSheet.current?.present()}
              className={cn(
                "size-12 items-center justify-center rounded-full",
                filterCount > 0 ? "bg-primary active:opacity-85" : "bg-card active:bg-control"
              )}
            >
              <Icon
                as={ListFilter}
                size={20}
                strokeWidth={2.4}
                className={filterCount > 0 ? "text-primary-foreground" : undefined}
              />
            </HapticPressable>
          </View>

          {filterCount > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-2 px-5"
            >
              {filter.kinds.map((kind) => (
                <Chip
                  key={kind}
                  removable
                  label={HISTORY_KIND_NAMES[kind]}
                  onPress={() =>
                    setFilter({ ...filter, kinds: filter.kinds.filter((other) => other !== kind) })
                  }
                />
              ))}
              {filter.people.map((id) => {
                const person = people.find((other) => other.id === id);
                return (
                  <Chip
                    key={id}
                    removable
                    label={person?.name ?? "Someone who left"}
                    left={person ? <UserAvatar {...person} size={34} /> : undefined}
                    onPress={() =>
                      setFilter({
                        ...filter,
                        people: filter.people.filter((other) => other !== id),
                      })
                    }
                  />
                );
              })}
            </ScrollView>
          ) : null}
        </View>
      )}

      {isPending ? (
        <HistorySkeleton />
      ) : isLoadingError ? (
        <View className="px-5">
          <ErrorCard
            title="Couldn’t load your history"
            error={error}
            onRetry={refetch}
            isRetrying={isRefetching}
          />
        </View>
      ) : rows.length === 0 ? (
        <NothingHere
          title={nothing?.title ?? "Nothing here yet"}
          line={nothing?.line ?? "Your past questions, Rallies and Photobooths end up here."}
          action={nothing?.action}
          onAction={clearAll}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={({ item }) => (
            <Row
              row={item}
              onOpen={(type, id) => router.push(`/groups/${groupId}/${type}/${id}` as Href)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 10 }}
          contentInsetAdjustmentBehavior="never"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          ListFooterComponent={
            isFetchingNextPage ? <Skeleton className="mt-2.5 h-[70px] rounded-[28px]" /> : undefined
          }
          refreshControl={
            <RefreshControl
              {...pull}
              colorsClassName="accent-muted-foreground"
              tintColorClassName="accent-muted-foreground"
            />
          }
        />
      )}

      <GroupHistoryFilterSheet
        ref={filterSheet}
        filter={filter}
        people={people}
        onApply={setFilter}
      />
    </View>
  );
}

function Row({
  row,
  onOpen,
}: {
  row: HistoryRow;
  onOpen: (type: "question" | "rally" | "photobooth", id: string) => void;
}) {
  if (row.type === "month") {
    return (
      <Text variant="heading" className="mb-2 mt-3.5">
        {row.title}
      </Text>
    );
  }

  return (
    <HapticPressable
      role="button"
      accessibilityLabel={row.label}
      onPress={() => onOpen(row.type, row.key)}
      className={cn(
        "bg-card pl-3.5 pr-5 active:bg-control",
        row.first && "rounded-t-[28px] pt-1",
        row.last && "rounded-b-[28px] pb-1"
      )}
      style={{ borderCurve: "continuous" }}
    >
      {row.first ? null : <View className="ml-14 h-px bg-fill" />}
      <View className="min-h-[70px] flex-row items-center gap-4 py-2">
        <View className="min-w-10 items-center">
          <Text
            maxFontSizeMultiplier={1.5}
            className="text-[24px] font-bold leading-[27px] tracking-[-0.7px]"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {row.day}
          </Text>
          <Text variant="caption" maxFontSizeMultiplier={1.5} className="text-muted-foreground">
            {row.weekday}
          </Text>
        </View>
        {/* Some questions are whole stories. They open in full. */}
        <View className="flex-1 gap-0.5">
          <Text className="font-medium" numberOfLines={6}>
            {row.title.trim()}
          </Text>
          {row.type === "rally" ? (
            <View className="flex-row items-center gap-1.5">
              <Icon as={Camera} size={15} className="text-muted-foreground" />
              <Text variant="caption" className="text-muted-foreground">
                Rally
              </Text>
            </View>
          ) : null}
        </View>
        {row.photo ? (
          <StyledImage
            uri={row.photo.url}
            cacheKey={row.photo._id}
            className="size-12 rounded-[14px]"
          />
        ) : null}
        {row.photos ? (
          <CardColors>
            <Pictures pictures={row.photos.map(({ _id, url }) => ({ uri: url, cacheKey: _id }))} />
          </CardColors>
        ) : null}
      </View>
    </HapticPressable>
  );
}

/** Fills the page down to the tab bar, or to the keyboard while searching. */
function NothingHere({
  title,
  line,
  action,
  onAction,
}: {
  title: string;
  line: string;
  /** Missing when there is nothing to clear. */
  action?: string;
  onAction: () => void;
}) {
  return (
    <View className="flex-1 px-5 pt-2.5">
      <PageNote title={title} line={line} className="flex-1">
        {action ? (
          <Button variant="secondary" className="mt-3" onPress={onAction}>
            <Text>{action}</Text>
          </Button>
        ) : null}
      </PageNote>
      <TabKeyboardSpace />
    </View>
  );
}

function HistorySkeleton() {
  return (
    <View className="px-5 pt-3.5" accessible accessibilityLabel="Loading">
      <Skeleton className="mb-3 h-6 w-32" />
      <View className="rounded-[28px] bg-card px-5 py-1">
        {[220, 180, 240, 150, 200, 170].map((width) => (
          <View key={width} className="h-[70px] flex-row items-center gap-5">
            <Skeleton className="h-9 w-8" />
            <Skeleton className="h-5" style={{ width }} />
          </View>
        ))}
      </View>
    </View>
  );
}

function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
