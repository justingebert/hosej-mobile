import { useLocalSearchParams } from "expo-router";
import { ChatMessages } from "@/components/chat/chat";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { useRally } from "@/lib/api/rally";
import { useGroupId } from "@/lib/group-id";
import { dayLine } from "@/lib/history";
import { RallyResults, ResultsSkeleton } from "./rally-results";

/** An old Rally from History: everything can be read, nothing changed. */
export function OldRallyScreen() {
  const groupId = useGroupId();
  const { rallyId } = useLocalSearchParams<{ rallyId: string }>();
  const { data: rally, error, isLoadingError, isPending } = useRally(groupId, rallyId);
  const { refreshing, refresh } = useRefresh(groupId);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} contentContainerClassName="grow gap-3 px-5 pt-3.5">
      {isPending ? (
        <ResultsSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load this Rally"
          error={error}
          onRetry={refresh}
          isRetrying={refreshing}
        />
      ) : (
        <>
          <RallyResults rally={rally} day={rally.votingEnd ? dayLine(rally.votingEnd) : undefined} />
          {rally.chat ? <ChatMessages groupId={groupId} chatId={rally.chat} /> : null}
        </>
      )}
    </Screen>
  );
}
