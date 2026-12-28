import { useCallback, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { ChatComposer, ChatMessages } from "@/components/chat/chat";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkFeatureSeen } from "@/lib/api/activity";
import { useActiveRallies, useSubmitPhoto, useVoteOnSubmission } from "@/lib/api/rally";
import { RallyStatus } from "@/lib/api/types/rally";
import type { PickedImage } from "@/lib/api/upload";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { firstRally, stageOf } from "@/lib/rally-state";
import { NextRallyRow, RallyEmptyGuide } from "./next-rally";
import { RallyResults } from "./rally-results";
import {
  RallyCheck,
  RallyCheckBar,
  RallyCollecting,
  RallyCollectingBar,
  RallySent,
} from "./rally-submit";
import { RallyVote } from "./rally-vote";

/** The running Rally: send a photo, vote, then the results and the chat. */
export function GroupRallyScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const scrollRef = useRef<ScrollViewInstance>(null);
  useMarkFeatureSeen(groupId, "rally");

  const active = useActiveRallies(groupId);
  const { refreshing, refresh } = useRefresh(groupId);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Picked but not sent, per Rally. Lives here so that it survives a reload, a
  // look at the other Rally and an upload that failed.
  const [picked, setPicked] = useState<Record<string, PickedImage | undefined>>({});
  // The one you just voted in. Its bars fill up, but not when you come back to it.
  const [votedId, setVotedId] = useState<string | null>(null);

  // The server's order changes with their state, and "Rally 1" has to stay the same.
  const rallies = [...(active.data?.rallies ?? [])].sort((a, b) => (a._id < b._id ? -1 : 1));
  const rally = rallies.find(({ _id }) => _id === selectedId) ?? firstRally(rallies, userId);
  const id = rally?._id ?? "";
  // Hold on to it, or the page would jump to another Rally after a vote.
  if (rally && id !== selectedId) setSelectedId(id);

  const submit = useSubmitPhoto(groupId, id, user?.id);
  const vote = useVoteOnSubmission(groupId, id);

  const showLatest = useCallback(() => {
    // Let the page get shorter above the keyboard before scrolling.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, []);

  if (active.isPending || active.isLoadingError || !rally) {
    return (
      <Screen fill onRefresh={refresh} refreshing={refreshing}>
        {active.isPending ? (
          <RallySkeleton />
        ) : active.isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the Rally"
            error={active.error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : (
          <RallyEmptyGuide groupId={groupId} next={active.data.next} />
        )}
      </Screen>
    );
  }

  const stage = stageOf(rally, userId);
  const isRunning = rallies.some(({ status }) => status !== RallyStatus.Results);
  const photo = stage === "collecting" ? picked[id] : undefined;
  const chatId = stage === "results" ? rally.chat : undefined;
  const pick = (image?: PickedImage) => setPicked((all) => ({ ...all, [id]: image }));
  // It may have moved on by now, or the answer got lost on the way.
  const onError = () => void active.refetch();

  return (
    <View className="flex-1 bg-background">
      {rallies.length > 1 ? (
        <View className="px-5 pt-3.5">
          <Segmented
            stretch
            options={rallies.map(({ _id }, index) => ({ label: `Rally ${index + 1}`, value: _id }))}
            value={id}
            onChange={(next) => {
              setSelectedId(next);
              setVotedId(null);
            }}
          />
        </View>
      ) : null}

      <Screen
        // Another Rally, or its results, start at the top.
        key={`${id}-${stage}`}
        ref={scrollRef}
        fill={stage !== "collecting" && !chatId}
        onRefresh={refresh}
        refreshing={refreshing}
        contentContainerClassName={
          chatId
            ? "grow gap-3 px-5 pt-3.5"
            : stage === "collecting"
              ? "grow gap-2.5 px-5 pt-3.5"
              : undefined
        }
      >
        {photo ? (
          <RallyCheck rally={rally} photo={photo} />
        ) : stage === "collecting" ? (
          <RallyCollecting rally={rally} />
        ) : stage === "sent" ? (
          <RallySent rally={rally} />
        ) : stage === "voting" ? (
          <RallyVote
            rally={rally}
            isSending={vote.isPending}
            onVote={(submissionId) => {
              setVotedId(id);
              vote.mutate(submissionId, { onError });
            }}
          />
        ) : (
          <>
            {isRunning ? null : <NextRallyRow groupId={groupId} next={active.data.next} />}
            <RallyResults rally={rally} animate={votedId === id} />
          </>
        )}
        {chatId ? (
          <ChatMessages key={chatId} groupId={groupId} chatId={chatId} onShowLatest={showLatest} />
        ) : null}
      </Screen>

      {photo ? (
        <RallyCheckBar
          isSending={submit.isPending}
          onSend={() => submit.mutate(photo, { onSuccess: () => pick(), onError })}
          onPick={pick}
        />
      ) : stage === "collecting" ? (
        <RallyCollectingBar onPick={pick} />
      ) : null}
      {chatId ? (
        <ChatComposer key={chatId} groupId={groupId} chatId={chatId} onShowLatest={showLatest} />
      ) : null}
    </View>
  );
}

function RallySkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="grow gap-2.5">
      <Skeleton className="h-7 w-5/6" />
      <Skeleton className="my-1.5 h-2.5 rounded-full" />
      <Skeleton className="grow rounded-[32px]" />
    </View>
  );
}
