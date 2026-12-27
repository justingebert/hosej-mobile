import { Stack } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, View, type ScrollViewInstance } from "react-native";
import { ChatComposer, ChatMessages } from "@/components/chat/chat";
import { QuestionEmptyGuide } from "@/components/groups/question/question-empty-guide";
import { QuestionRating } from "@/components/groups/question/question-rating";
import { QuestionResults } from "@/components/groups/question/question-results";
import { QuestionSkeleton } from "@/components/groups/question/question-states";
import { QuestionVoting } from "@/components/groups/question/question-voting";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { useMarkFeatureSeen } from "@/lib/api/activity";
import { useGroup } from "@/lib/api/groups";
import { useActiveQuestions, useVoteOnQuestion } from "@/lib/api/questions";
import type { VoteResponseValue } from "@/lib/api/types/question";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { layoutOf, personOf, voteOf } from "@/lib/question-state";

/** Today's questions: vote first, then the results and the chat on the same page. */
export function GroupQuestionScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const page = usePageSize();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useMarkFeatureSeen(groupId, "question");

  const active = useActiveQuestions(groupId);
  const group = useGroup(groupId);
  const vote = useVoteOnQuestion(groupId);
  const { refreshing, refresh } = useRefresh(groupId);

  // What is picked but not sent, per question. Lives here so that it survives a
  // reload, a look at the other question and a vote that failed.
  const [drafts, setDrafts] = useState<Record<string, VoteResponseValue>>({});
  // The missing answer someone types, per question. Stays when another one is picked.
  const [newAnswers, setNewAnswers] = useState<Record<string, string>>({});
  // Voted, even if the list couldn't be loaded again since.
  const [votedIds, setVotedIds] = useState<string[]>([]);
  // The vote you just sent. Its bars fill up, but not when you come back to it.
  const [sentId, setSentId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const questions = active.data?.questions ?? [];
  const hasVoted = (question: (typeof questions)[number]) =>
    question.userHasVoted || votedIds.includes(question._id);
  const question =
    questions.find(({ _id }) => _id === selectedId) ??
    questions.find((other) => !hasVoted(other)) ??
    questions[0];
  // Hold on to it, or the page would jump to the next question after a vote.
  if (question && question._id !== selectedId) setSelectedId(question._id);

  const showLatest = useCallback(() => {
    // Let the page get shorter above the keyboard before scrolling.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, []);

  // The text field is the last thing on the page: a long question would leave it
  // behind the keyboard.
  const isWriting =
    !!question &&
    (question.questionType === "text" || !!question.canAddOptions) &&
    !hasVoted(question);
  useEffect(() => {
    if (!isWriting) return;
    const shown = Keyboard.addListener("keyboardDidShow", () =>
      scrollRef.current?.scrollToEnd({ animated: true })
    );
    return () => shown.remove();
  }, [isWriting]);

  if (active.isPending || group.isPending || active.isLoadingError || group.isLoadingError || !question) {
    return (
      <Screen fill onRefresh={refresh} refreshing={refreshing}>
        {active.isPending || group.isPending ? (
          <QuestionSkeleton />
        ) : active.isLoadingError || group.isLoadingError ? (
          <ErrorCard
            title="Couldn’t load today’s question"
            error={active.error ?? group.error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : (
          <QuestionEmptyGuide groupId={groupId} />
        )}
      </Screen>
    );
  }

  const id = question._id;
  const voted = hasVoted(question);
  const layout = layoutOf(question, page, question.canAddOptions);
  const people = group.data.members.map((member) =>
    personOf({ userId: member.user, username: member.name }, group.data.members, userId)
  );
  const myName = people.find((person) => person.id === userId)?.name ?? "";
  const newAnswer = newAnswers[id] ?? "";
  const { label, response, newOption } = voteOf(question, drafts[id], myName, newAnswer);

  // These are usually longer than the page.
  const scrolls =
    ["long", "many", "pairing", "pictures"].includes(layout) || question.question.length > 160;

  const send = () => {
    if (!response) return;
    setSentId(id);
    vote.mutate(
      { questionId: id, response, newOption },
      {
        onSuccess: () => setVotedIds((ids) => [...ids, id]),
        // It may be yesterday's question by now.
        onError: () => void active.refetch(),
      }
    );
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerTitle:
            questions.length > 1
              ? () => (
                  <View
                    className="h-9 justify-center"
                    style={{ width: Math.min(74 * questions.length, 220) }}
                  >
                    <Segmented
                      stretch
                      options={questions.map(({ _id }, index) => ({
                        label: String(index + 1),
                        value: _id,
                      }))}
                      value={id}
                      onChange={(next) => {
                        setSelectedId(next);
                        setSentId(null);
                      }}
                    />
                  </View>
                )
              : undefined,
        }}
      />

      <Screen
        // Another question, or its results, start at the top.
        key={`${id}-${voted}`}
        ref={scrollRef}
        onRefresh={refresh}
        refreshing={refreshing}
        contentContainerClassName={voted ? "gap-3 px-4 pb-3.5 pt-3.5" : "grow px-5 pb-2 pt-4"}
      >
        {voted ? (
          <>
            <QuestionResults question={question} animate={sentId === id} onReload={refresh} />
            <QuestionRating question={question} />
            {question.chat ? (
              <ChatMessages
                key={question.chat}
                groupId={groupId}
                chatId={question.chat}
                onShowLatest={showLatest}
              />
            ) : null}
          </>
        ) : (
          <QuestionVoting
            question={question}
            layout={layout}
            draft={drafts[id]}
            onChange={(draft) => setDrafts((all) => ({ ...all, [id]: draft }))}
            newAnswer={newAnswer}
            onNewAnswer={(text) => {
              setNewAnswers((all) => ({ ...all, [id]: text }));
              // The field gets taller with every line.
              showLatest();
            }}
            people={people}
            onReload={refresh}
          />
        )}
      </Screen>

      {!voted ? (
        <BottomBar line={scrolls}>
          <Button size="lg" disabled={!response || vote.isPending} onPress={send}>
            <Text>{label}</Text>
          </Button>
        </BottomBar>
      ) : question.chat ? (
        <ChatComposer
          key={question.chat}
          groupId={groupId}
          chatId={question.chat}
          onShowLatest={showLatest}
        />
      ) : null}
    </View>
  );
}
