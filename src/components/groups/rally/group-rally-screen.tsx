import { useCallback, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { ChatComposer } from "@/components/chat/chat";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { useMarkFeatureSeen } from "@/lib/api/activity";
import { useActiveRallies } from "@/lib/api/rally";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { RallyStatus, type RallyDTO } from "@/lib/api/types/rally";
import { RallyEmptyGuide } from "./rally-empty-guide";
import { RallyResults } from "./rally-results";
import { RallySubmit } from "./rally-submit";
import { RallyVote } from "./rally-vote";
import { deriveUserState } from "./rally-utils";

// Phase label only — never a deadline. Rallies advance on the daily cron, so any
// exact time we printed would be a promise the backend doesn't keep. The
// submission phase adds a coarse whole-days bar (see deriveSubmissionWindow);
// voting and results get nothing but this label. See docs/migration-decisions.md.
const PHASE_LABEL: Partial<Record<RallyStatus, string>> = {
  [RallyStatus.Submission]: "Submissions open",
  [RallyStatus.Voting]: "Voting open",
  [RallyStatus.Results]: "Results",
};

export function GroupRallyScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const groupId = useGroupId();
  useMarkFeatureSeen(groupId, "rally");
  const { user } = useAuth();
  const { data, error, isError, isPending, isRefetching, refetch } = useActiveRallies(groupId);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rallies = data ?? [];
  const activeRally = rallies.find((rally) => rally._id === selectedId) ?? rallies[0];
  const loadedRally = !isPending && !isError ? activeRally : undefined;
  const { hasSubmitted, hasVoted } = deriveUserState(loadedRally, user?.id);

  // Results stand in for the voting screen once you've voted, and for everyone
  // in the results phase.
  const showResults =
    !!loadedRally &&
    (loadedRally.status === RallyStatus.Results ||
      (loadedRally.status === RallyStatus.Voting && hasVoted));
  const composerChatId = showResults ? loadedRally?.chat : undefined;

  const scrollChatToEnd = useCallback(() => {
    // Let the optimistic message lay out before scrolling it into view.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, []);

  return (
    <View className="flex-1 bg-background">
      {/* A group can run several concurrent rallies; one is the default. */}
      {loadedRally && rallies.length > 1 ? (
        <View className="bg-background px-4 py-2">
          <Segmented
            stretch
            options={rallies.map((rally, index) => ({
              label: `Rally ${index + 1}`,
              value: rally._id,
            }))}
            value={loadedRally._id}
            onChange={setSelectedId}
          />
        </View>
      ) : null}

      <Screen
        ref={scrollRef}
        fill={!composerChatId}
        onRefresh={refetch}
        refreshing={isRefetching}
        contentContainerClassName={loadedRally ? "grow gap-6 px-4 py-2" : undefined}
      >
        {isPending ? (
          <RallySkeleton />
        ) : isError ? (
          <ErrorCard
            title="Could not load rallies"
            error={error}
            onRetry={refetch}
            isRetrying={isRefetching}
          />
        ) : rallies.length === 0 ? (
          <RallyEmptyGuide groupId={groupId} />
        ) : loadedRally ? (
          <RallyPhase
            key={loadedRally._id}
            rally={loadedRally}
            hasSubmitted={hasSubmitted}
            showResults={showResults}
          />
        ) : null}
      </Screen>

      {composerChatId ? (
        <ChatComposer
          key={composerChatId}
          groupId={groupId}
          chatId={composerChatId}
          onShowLatest={scrollChatToEnd}
        />
      ) : null}
    </View>
  );
}

function RallyPhase({
  rally,
  hasSubmitted,
  showResults,
}: {
  rally: RallyDTO;
  hasSubmitted: boolean;
  showResults: boolean;
}) {
  return (
    // `grow` (not `flex-1`) all the way down to the action buttons: it fills the
    // scroll container's spare height so the actions sit at the bottom, while
    // keeping flexBasis auto so tall content still measures and scrolls.
    <View className="grow gap-6">
      <View className="gap-2 rounded-2xl bg-card p-5" style={{ borderCurve: "continuous" }}>
        <Text className="text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {PHASE_LABEL[rally.status] ?? "Rally"}
        </Text>
        <Text className="text-center text-lg font-bold text-card-foreground">{rally.task}</Text>
      </View>

      {showResults ? (
        <RallyResults rally={rally} />
      ) : rally.status === RallyStatus.Submission ? (
        <RallySubmit rally={rally} hasSubmitted={hasSubmitted} />
      ) : rally.status === RallyStatus.Voting ? (
        <RallyVote rally={rally} />
      ) : null}
    </View>
  );
}

function RallySkeleton() {
  return (
    <View className="gap-6">
      <View className="gap-2 rounded-2xl bg-card p-5">
        <Skeleton className="h-3 w-32 self-center rounded-full" />
        <Skeleton className="h-5 w-3/4 self-center rounded-md" />
      </View>
      <Skeleton className="h-4 w-40 self-center rounded-full" />
      <View className="gap-3 rounded-2xl border border-border bg-card p-3">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </View>
    </View>
  );
}
