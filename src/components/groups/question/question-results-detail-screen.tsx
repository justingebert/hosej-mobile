import { type Href, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { ErrorCard } from "@/components/ui/error-card";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useGroup } from "@/lib/api/groups";
import { useQuestion, useQuestionResults } from "@/lib/api/questions";
import {
  PairingKeySource,
  type QuestionDTO,
  type QuestionResultsResponseDTO,
} from "@/lib/api/types/question";
import type { GroupDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import {
  answersByPerson,
  barsOf,
  barSize,
  choicesOf,
  layoutOf,
  missingLine,
  nobodyPicked,
  pairingRows,
  personByName,
  personOf,
  topPick,
  turnout,
  type Bar,
  type Voter,
} from "@/lib/question-state";
import { cn } from "@/lib/utils";
import { Thumbnail } from "./question-pictures";
import { votersOf } from "./question-results";
import { usePageSize } from "./use-page-size";
import { useRefresh } from "./use-refresh";

const VIEWS: { label: string; value: "answer" | "person" }[] = [
  { label: "By answer", value: "answer" },
  { label: "By person", value: "person" },
];

/** The same results with names. */
export function QuestionResultsDetailScreen() {
  const groupId = useGroupId();
  const { questionId, key } = useLocalSearchParams<{ questionId: string; key?: string }>();
  const page = usePageSize();
  const [view, setView] = useState(VIEWS[0].value);
  const { refreshing, refresh } = useRefresh(groupId);

  const question = useQuestion(groupId, questionId);
  const results = useQuestionResults(groupId, questionId);
  const group = useGroup(groupId);
  const isPending = question.isPending || results.isPending || group.isPending;
  const isLoadingError = question.isLoadingError || results.isLoadingError || group.isLoadingError;

  const layout = question.data && layoutOf(question.data, page);
  const columns =
    question.data &&
    barSize(layout!, choicesOf(question.data).map(({ label }) => label), page) === "two";
  const hasViews = !!layout && layout !== "text" && layout !== "pairing" && !columns;

  return (
    <View className="flex-1 bg-background">
      {layout === "text" ? <Stack.Screen options={{ title: "Who wrote what" }} /> : null}
      {hasViews && !isPending && !isLoadingError ? (
        <View className="px-5 pb-0.5 pt-2.5">
          <Segmented stretch options={VIEWS} value={view} onChange={setView} />
        </View>
      ) : null}

      <Screen key={view} onRefresh={refresh} refreshing={refreshing}>
        {isPending ? (
          <DetailSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load who voted what"
            error={question.error ?? results.error ?? group.error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : layout === "pairing" ? (
          <PairingDetails question={question.data} data={results.data} group={group.data} name={key} />
        ) : (
          <Details
            question={question.data}
            data={results.data}
            group={group.data}
            view={layout === "text" ? "person" : columns ? "columns" : view}
          />
        )}
      </Screen>
    </View>
  );
}

type DetailsProps = {
  question: QuestionDTO;
  data: QuestionResultsResponseDTO;
  group: GroupDTO;
};

function Details({
  question,
  data,
  group: { members },
  view,
}: DetailsProps & { view: "answer" | "person" | "columns" }) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const { questionType } = question;

  const choices = choicesOf(question);
  const bars = barsOf(choices, data, userId);
  const { voted, missing } = turnout(votersOf(data), members, userId, question);
  const notVoted = missingLine(missing.map(({ label }) => label));

  // The names in the answers: people of the group, or who voted and left since.
  const people = [
    ...members.map((member) =>
      personOf({ userId: member.user, username: member.name }, members, userId)
    ),
    ...voted,
  ];
  const personIn = (value: string) =>
    questionType === "users" ? personByName(value, people) : null;
  const nameOf = ({ value, label }: { value: string; label: string }) =>
    personIn(value)?.label ?? label;

  if (view === "person") {
    return (
      <View>
        {answersByPerson(bars, members, userId).map(({ person, answers }, index) => (
          <PersonRow key={person.id ?? index} person={person}>
            {answers.map((answer) =>
              answer.imageUrl ? (
                <Thumbnail
                  key={answer.value}
                  uri={answer.imageUrl}
                  cacheKey={answer.value}
                  size={64}
                />
              ) : (
                <Text key={answer.value} variant="secondary">
                  {nameOf(answer)}
                </Text>
              )
            )}
          </PersonRow>
        ))}
        {missing.map((person) => (
          <PersonRow key={person.id} person={person}>
            <Text variant="secondary">
              {person.label === "You" ? "Haven’t" : "Hasn’t"}{" "}
              {questionType === "text" ? "answered" : "voted"}
            </Text>
          </PersonRow>
        ))}
      </View>
    );
  }

  if (view === "columns") {
    return (
      <>
        <Text variant="heading" className="mb-2">
          {question.question}
        </Text>
        <View className="flex-row gap-2.5">
          {choices.map((choice) => {
            const bar = bars.find(({ value }) => value === choice.value);
            return (
              <View
                key={choice.value}
                className="flex-1 rounded-[28px] bg-card px-[18px] py-5"
                style={{ borderCurve: "continuous" }}
              >
                <Text variant="heading">{choice.label}</Text>
                <Text className="mb-4 text-muted-foreground">{bar?.percent ?? 0}%</Text>
                <View className="gap-2.5">
                  {turnout(bar?.users ?? [], members, userId, question).voted.map((person, index) => (
                    <View key={person.id ?? index} className="flex-row items-center gap-2.5">
                      <UserAvatar {...person} />
                      <Text numberOfLines={1} className="shrink font-medium">
                        {person.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
        <Hint text={notVoted} />
      </>
    );
  }

  const isRating = questionType === "rating";
  const cards = isRating ? [...bars].sort((a, b) => Number(a.value) - Number(b.value)) : bars;
  const unpicked = choices.filter(({ value }) => !bars.some((bar) => bar.value === value));

  return (
    <>
      {cards.map((bar) => (
        <AnswerCard
          key={bar.value}
          bar={bar}
          voters={turnout(bar.users, members, userId, question).voted}
          title={nameOf(bar)}
          person={personIn(bar.value)}
          big={isRating}
        />
      ))}
      <Hint text={notVoted} />
      <Hint
        text={isRating ? null : nobodyPicked(unpicked.map(nameOf), questionType === "users")}
      />
    </>
  );
}

/** Choose a person first, then see who gave them what. */
function PairingDetails({ question, data, group, name }: DetailsProps & { name?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const { voted, missing } = turnout(votersOf(data), group.members, userId, question);
  const people = group.members.map((member) =>
    personOf({ userId: member.user, username: member.name }, group.members, userId)
  );
  const personIn = (key: string) =>
    question.pairing?.keySource === PairingKeySource.Members
      ? personByName(key, [...people, ...voted])
      : null;

  const chosen = data.pairingResults?.find(({ key }) => key === name);
  if (chosen) {
    const person = personIn(chosen.key);
    const bars = barsOf(
      [],
      {
        results: chosen.valueCounts.map(({ value, ...count }) => ({ option: value, ...count })),
        totalVotes: data.totalVotes,
        multiSelect: false,
      },
      userId
    );
    return (
      <>
        <View className="mb-2.5 flex-row items-center gap-3.5">
          {person ? <UserAvatar {...person} size={56} /> : null}
          <Text variant="question" className="shrink">
            {person?.label ?? chosen.key}
          </Text>
        </View>
        {bars.map((bar) => (
          <AnswerCard
            key={bar.value}
            bar={bar}
            voters={turnout(bar.users, group.members, userId, question).voted}
            title={bar.label}
          />
        ))}
        <Hint text={missingLine(missing.map(({ label }) => label))} />
      </>
    );
  }

  return (
    <View>
      {pairingRows(data.pairingResults).map(({ key, valueCounts }) => {
        const person = personIn(key);
        return (
          <PersonRow
            key={key}
            person={person}
            label={person?.label ?? key}
            onPress={() =>
              router.push({
                pathname: "/groups/[groupId]/question/[questionId]/resultsdetailed",
                params: { groupId: question.groupId, questionId: question._id, key },
              } as Href)
            }
          >
            <Text variant="secondary">
              {topPick(valueCounts, data.totalVotes)?.detail ?? "Nobody voted"}
            </Text>
          </PersonRow>
        );
      })}
    </View>
  );
}

/** One answer, and who picked it. */
function AnswerCard({
  bar,
  voters,
  title,
  person,
  big = false,
}: {
  bar: Bar;
  voters: Voter[];
  title: string;
  /** When the answer is someone. */
  person?: Voter | null;
  /** For numbers. */
  big?: boolean;
}) {
  return (
    <View className="gap-3 rounded-[24px] bg-card p-4" style={{ borderCurve: "continuous" }}>
      <View className="flex-row items-center gap-3 px-0.5">
        {person ? <UserAvatar {...person} size={34} /> : null}
        {bar.imageUrl ? (
          <Thumbnail uri={bar.imageUrl} cacheKey={bar.value} size={88} />
        ) : null}
        <Text
          className={cn("flex-1 font-semibold", big && "text-[28px] font-bold leading-[32px]")}
        >
          {title}
        </Text>
        <Text className="font-semibold" style={{ fontVariant: ["tabular-nums"] }}>
          {bar.percent}%
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-1.5">
        {voters.map((voter, index) => (
          <View
            key={voter.id ?? index}
            className="min-h-9 max-w-full flex-row items-center gap-[7px] rounded-full bg-background py-1 pl-1 pr-[13px]"
          >
            <UserAvatar {...voter} size={28} />
            <Text variant="secondary" numberOfLines={1} className="shrink font-medium text-foreground">
              {voter.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function PersonRow({
  person,
  label = person?.label,
  onPress,
  children,
}: {
  person: Voter | null;
  label?: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <HapticPressable
      disabled={!onPress}
      role={onPress ? "button" : undefined}
      onPress={onPress}
      // The line runs on to the edge of the page.
      className="-mr-5 min-h-[68px] flex-row items-center gap-3.5 border-b border-fill py-2.5 pr-5 active:opacity-50"
    >
      {person ? <UserAvatar {...person} /> : null}
      <View className="flex-1">
        <Text className="font-semibold">{label}</Text>
        {children}
      </View>
      {onPress ? (
        <Icon as={ChevronRight} size={16} strokeWidth={2.4} className="text-subtle-foreground" />
      ) : null}
    </HapticPressable>
  );
}

function Hint({ text }: { text: string | null }) {
  return text ? <Text variant="secondary">{text}</Text> : null;
}

function DetailSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="gap-2.5">
      <Skeleton className="mb-2 h-10 rounded-full" />
      <Skeleton className="h-28 rounded-[24px]" />
      <Skeleton className="h-28 rounded-[24px]" />
      <Skeleton className="h-28 rounded-[24px]" />
    </View>
  );
}
