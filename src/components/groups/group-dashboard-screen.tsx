import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import { CHRISTMAS, SnowCap, Snowfall } from "@/components/groups/christmas";
import { StartButtons } from "@/components/groups/question/question-empty-guide";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountBadge } from "@/components/ui/count-badge";
import { ErrorCard } from "@/components/ui/error-card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import type { Person } from "@/components/ui/user-avatar";
import { useMissedActivity } from "@/lib/api/activity";
import { useGroup } from "@/lib/api/groups";
import { useActiveJukeboxes } from "@/lib/api/jukebox";
import { useActiveQuestions } from "@/lib/api/questions";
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
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { useRefetchOnReturn } from "@/lib/use-refetch-on-return";

export function GroupDashboardScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  const questions = useActiveQuestions(groupId);
  const group = useGroup(groupId);
  const rallies = useActiveRallies(groupId);
  const jukeboxes = useActiveJukeboxes(groupId);
  // Only the numbers on the cards: without them, the cards just show none.
  const { data: missed, refetch: refetchMissed } = useMissedActivity(groupId);

  // Opening the Rally page is what makes "See who won" old news, and only the
  // group knows when that was.
  const refetchGroup = group.refetch;
  useRefetchOnReturn(refetchGroup);

  const isPending = questions.isPending || group.isPending;
  const isLoadingError = questions.isLoadingError || group.isLoadingError;
  const members = group.data?.members ?? [];
  const lastSeenRally = members.find((member) => member.user === userId)?.lastSeenAt.rally ?? null;

  const refetchMain = () => Promise.all([questions.refetch(), refetchGroup()]);
  const pull = usePullToRefresh(() =>
    Promise.all([refetchMain(), refetchMissed(), rallies.refetch(), jukeboxes.refetch()])
  );

  return (
    <Screen fill {...pull}>
      {isPending ? (
        <MainCardSkeleton />
      ) : isLoadingError ? (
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
          news={missed?.rally ?? 0}
        />
        <FeatureCard
          title="Jukebox"
          href={`/groups/${groupId}/jukebox` as Href}
          isPending={jukeboxes.isPending}
          line={jukeboxes.data && jukeboxLine(jukeboxes.data, userId)}
          news={missed?.jukebox ?? 0}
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
  const action = state.action === "answer" ? "Answer" : "Results and chat";
  const answered = state.answered.flatMap((id) => people.find((person) => person.id === id) ?? []);

  return (
    <View className="grow">
      <Card
        tone={state.tone}
        className="grow"
        // The whole card opens the question, and a screen reader still finds the
        // texts and the button one by one.
        onPress={state.action === "start" ? undefined : openQuestion}
        accessible={false}
      >
        {CHRISTMAS ? <Snowfall /> : null}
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
          {answered.length > 0 ? (
            <AvatarStack people={answered} label="Answered" hats={CHRISTMAS} />
          ) : null}
          <Text className="text-muted-foreground">{state.line}</Text>
        </View>

        {state.action === "start" ? (
          <StartButtons groupId={groupId} />
        ) : (
          <Button
            size="lg"
            accessibilityLabel={news > 0 ? `${action}, ${news} new` : action}
            onPress={openQuestion}
          >
            <Text>{action}</Text>
          </Button>
        )}
        {CHRISTMAS ? <SnowCap seed={3} /> : null}
      </Card>
      {/* Without a question there is nothing to open, and it would never go away. */}
      {state.action === "start" ? null : <CountBadge count={news} />}
    </View>
  );
}

function FeatureCard({
  title,
  href,
  isPending,
  line,
  news,
}: {
  title: string;
  href: Href;
  isPending: boolean;
  /** Missing when it failed to load: the card shows its name and still opens. */
  line?: FeatureLine;
  news: number;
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
    <View className="flex-1">
      <Card
        size="small"
        className="min-h-[150px] grow justify-between gap-4"
        accessibilityLabel={[title, news > 0 && `${news} new`, line?.text].filter(Boolean).join(", ")}
        onPress={() => router.push(href)}
      >
        <Text variant="heading">{title}</Text>
        {line ? (
          <Text className={line.todo ? "font-semibold" : "text-muted-foreground"}>{line.text}</Text>
        ) : null}
        {CHRISTMAS ? <SnowCap seed={title.length} depth={0.7} /> : null}
      </Card>
      <CountBadge count={news} />
    </View>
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
