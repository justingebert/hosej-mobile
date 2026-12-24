import { useLocalSearchParams } from "expo-router";
import { ChatMessages } from "@/components/chat/chat";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { useQuestion } from "@/lib/api/questions";
import { useGroupId } from "@/lib/group-id";
import { RatingCounts } from "./question-rating";
import { QuestionResults } from "./question-results";
import { QuestionSkeleton } from "./question-states";
import { useRefresh } from "./use-refresh";

/** An old question from History: everything can be read, nothing changed. */
export function QuestionResultsScreen() {
  const groupId = useGroupId();
  const { questionId } = useLocalSearchParams<{ questionId: string }>();
  const { data: question, error, isLoadingError, isPending } = useQuestion(groupId, questionId);
  const { refreshing, refresh } = useRefresh(groupId);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {isPending ? (
        <QuestionSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load this question"
          error={error}
          onRetry={refresh}
          isRetrying={refreshing}
        />
      ) : (
        <>
          <QuestionResults question={question} onReload={refresh} />
          <RatingCounts rating={question.rating} />
          {question.chat ? <ChatMessages groupId={groupId} chatId={question.chat} /> : null}
        </>
      )}
    </Screen>
  );
}
