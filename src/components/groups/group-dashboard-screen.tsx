import { type Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { View } from "react-native";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import type { Person } from "@/components/ui/user-avatar";
import { useMissedActivity } from "@/lib/api/activity";
import { useGroup } from "@/lib/api/groups";
import { useActiveJukeboxes } from "@/lib/api/jukebox";
import { useActivateNextQuestion, useActiveQuestions } from "@/lib/api/questions";
import { useActiveRallies } from "@/lib/api/rally";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import {
  jukeboxLine,
  questionCard,
  rallyLine,
  type FeatureLine,
  type QuestionCard,
} from "@/lib/home-state";
import { toastInfo } from "@/lib/toast";

export function GroupDashboardScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  const questions = useActiveQuestions(groupId);
  const group = useGroup(groupId);
  const rallies = useActiveRallies(groupId);
  const jukeboxes = useActiveJukeboxes(groupId);
  // Only a number on the button: without it, the button just shows no number.
  const { data: missed, refetch: refetchMissed } = useMissedActivity(groupId);

  // Opening the Rally page is what makes "See who won" old news, and only the
  // group knows when that was.
  const refetchGroup = group.refetch;
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (opened.current) void refetchGroup();
      opened.current = true;
    }, [refetchGroup])
  );

  const isPending = questions.isPending || group.isPending;
  const isError = questions.isError || group.isError;
  const members = group.data?.members ?? [];
  const lastSeenRally = members.find((member) => member.user === userId)?.lastSeenAt.rally ?? null;

  const refetchMain = () => {
    void questions.refetch();
    void refetchGroup();
  };
  const refetchAll = () => {
    refetchMain();
    void refetchMissed();
    void rallies.refetch();
    void jukeboxes.refetch();
  };

  return (
    <Screen fill onRefresh={refetchAll} refreshing={questions.isRefetching}>
      {isPending ? (
        <MainCardSkeleton />
      ) : isError ? (
        <ErrorCard
          title="Couldn’t load today’s question"
          error={questions.error ?? group.error}
          onRetry={refetchMain}
          isRetrying={questions.isRefetching || group.isRefetching}
        />
      ) : (
        <MainCard
          groupId={groupId}
          state={questionCard(questions.data?.questions ?? [], members, userId)}
          people={members.map(({ user: id, name, avatarUrl }) => ({ id, name, avatarUrl }))}
          news={missed?.question ?? 0}
        />
      )}

      <View className="flex-row gap-2.5">
        <FeatureCard
          title="Rally"
          href={`/groups/${groupId}/rally` as Href}
          isPending={rallies.isPending || group.isPending}
          line={rallies.data && rallyLine(rallies.data, userId, lastSeenRally)}
        />
        <FeatureCard
          title="Jukebox"
          href={`/groups/${groupId}/jukebox` as Href}
          isPending={jukeboxes.isPending}
          line={jukeboxes.data && jukeboxLine(jukeboxes.data, userId)}
        />
      </View>
    </Screen>
  );
}

function MainCard({
  groupId,
  state,
  people,
  news,
}: {
  groupId: string;
  state: QuestionCard;
  people: Person[];
  news: number;
}) {
  const router = useRouter();
  const openQuestion = () => router.push(`/groups/${groupId}/question` as Href);
  const answered = state.answered.flatMap((id) => people.find((person) => person.id === id) ?? []);

  return (
    <Card
      tone={state.tone}
      className="grow"
      // The whole card opens the question, and a screen reader still finds the
      // texts and the button one by one.
      onPress={state.action === "start" ? undefined : openQuestion}
      accessible={false}
    >
      <View className="flex-row items-start justify-between gap-3 px-1">
        <Text variant="headline" className="flex-1">
          {state.headline}
        </Text>
        {state.ring ? (
          <View className="mt-[3px]">
            <ProgressRing
              value={(state.ring.done / state.ring.total) * 100}
              label={`${state.ring.done} of ${state.ring.total} answers are in`}
            />
          </View>
        ) : null}
      </View>

      <View className="mt-auto gap-2 px-1 pb-[18px] pt-6">
        {answered.length > 0 ? <AvatarStack people={answered} label="Answered" /> : null}
        <Text className="text-muted-foreground">{state.line}</Text>
      </View>

      {state.action === "start" ? (
        <StartButtons groupId={groupId} />
      ) : (
        <Button size="lg" onPress={openQuestion}>
          <Text>{state.action === "answer" ? "Answer" : "Results and chat"}</Text>
          {state.action === "results" && news > 0 ? (
            <Text className="font-normal">{news} new</Text>
          ) : null}
        </Button>
      )}
    </Card>
  );
}

function StartButtons({ groupId }: { groupId: string }) {
  const router = useRouter();
  const activate = useActivateNextQuestion(groupId);

  const start = () =>
    activate.mutate(undefined, {
      onSuccess: ({ activated }) => {
        // Takes the place of the hook's own message.
        if (activated === 0) toastInfo("No questions left", "Write one for your group.");
      },
    });

  return (
    <>
      <Button size="lg" disabled={activate.isPending} onPress={start}>
        <Text>Start next question</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        className="mt-2"
        onPress={() => router.navigate(`/groups/${groupId}/create?tab=question` as Href)}
      >
        <Text>Write a question</Text>
      </Button>
    </>
  );
}

function FeatureCard({
  title,
  href,
  isPending,
  line,
}: {
  title: string;
  href: Href;
  isPending: boolean;
  /** Missing when it failed to load: the card shows its name and still opens. */
  line?: FeatureLine;
}) {
  const router = useRouter();

  if (isPending) {
    return (
      <Card size="small" className="min-h-[150px] flex-1 justify-between">
        <Skeleton className="mt-1 h-5 w-[84px]" />
        <Skeleton className="mb-1 h-4 w-[118px]" />
      </Card>
    );
  }

  return (
    <Card
      size="small"
      className="min-h-[150px] flex-1 justify-between gap-4"
      onPress={() => router.push(href)}
    >
      <Text variant="heading">{title}</Text>
      {line ? (
        <Text className={line.todo ? "font-semibold" : "text-muted-foreground"}>{line.text}</Text>
      ) : null}
    </Card>
  );
}

function MainCardSkeleton() {
  return (
    <Card className="min-h-[280px] grow" accessible accessibilityLabel="Loading">
      <View className="flex-row justify-between px-1 pt-2">
        <View className="gap-4">
          <Skeleton className="h-[34px] w-[130px]" />
          <Skeleton className="h-[34px] w-[190px]" />
        </View>
        <View className="-mt-[5px] size-11 rounded-full border-[7px] border-control" />
      </View>
      <Skeleton className="mb-5 ml-1 mt-auto h-4 w-[180px]" />
      <Skeleton className="h-[52px] rounded-full" />
    </Card>
  );
}
