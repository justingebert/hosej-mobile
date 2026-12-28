import { type Href, useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { ResultBar } from "@/components/ui/result-bar";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useGroup } from "@/lib/api/groups";
import { useQuestionResults } from "@/lib/api/questions";
import {
  PairingKeySource,
  type QuestionDTO,
  type QuestionResultsResponseDTO,
} from "@/lib/api/types/question";
import type { GroupDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import {
  averageOf,
  barsOf,
  choicesOf,
  highestFirst,
  layoutOf,
  pairingRows,
  personByName,
  personOf,
  topPick,
  votesLine,
  type Bar,
} from "@/lib/question-state";
import { QuestionPicture } from "./question-picture";
import { Thumbnail } from "./question-pictures";
import { ResultsSkeleton } from "./question-states";
import { usePageSize } from "./use-page-size";

/** The question, how many voted, and what they said. No names here. */
export function QuestionResults({
  question,
  animate = false,
  onReload,
}: {
  question: QuestionDTO;
  /** Fill the bars: right after voting, once. */
  animate?: boolean;
  onReload: () => void;
}) {
  const { groupId, _id: id } = question;
  const results = useQuestionResults(groupId, id);
  const group = useGroup(groupId);
  // The longest questions fill two pages, and the results would be below them.
  const [short, setShort] = useState(question.question.length > 300);

  return (
    <View>
      <Text
        variant={question.question.length > 160 ? "heading" : "question"}
        numberOfLines={short ? 5 : undefined}
      >
        {question.question}
      </Text>
      {short ? (
        <Button variant="link" size="sm" className="self-start px-0" onPress={() => setShort(false)}>
          <Text>Show all</Text>
        </Button>
      ) : null}
      {question.image && question.imageUrl ? (
        <View className="mt-3.5">
          <QuestionPicture uri={question.imageUrl} cacheKey={question.image} onRetry={onReload} />
        </View>
      ) : null}

      {results.isPending || group.isPending ? (
        <ResultsSkeleton />
      ) : results.isLoadingError || group.isLoadingError ? (
        <Button
          variant="link"
          size="sm"
          className="self-start px-0"
          onPress={() => {
            void results.refetch();
            void group.refetch();
          }}
        >
          <Text>Couldn’t load the results · Try again</Text>
        </Button>
      ) : (
        <Results question={question} data={results.data} group={group.data} animate={animate} />
      )}
    </View>
  );
}

function Results({
  question,
  data,
  group,
  animate,
}: {
  question: QuestionDTO;
  data: QuestionResultsResponseDTO;
  group: GroupDTO;
  animate: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const page = usePageSize();

  const layout = layoutOf(question, page);
  const choices = choicesOf(question);
  const bars = barsOf(choices, data, userId);
  const people = group.members.map((member) =>
    personOf({ userId: member.user, username: member.name }, group.members, userId)
  );

  const openDetails = (key?: string) =>
    router.push({
      pathname: "/groups/[groupId]/question/[questionId]/resultsdetailed",
      params: { groupId: question.groupId, questionId: question._id, ...(key ? { key } : {}) },
    } as Href);

  const bar = ({ label, value, imageUrl, percent, leading }: Bar) => {
    const person = layout === "people" ? personByName(value, people) : null;
    return (
      <ResultBar
        key={value}
        left={
          person ? (
            <UserAvatar {...person} size={38} />
          ) : imageUrl ? (
            <Thumbnail uri={imageUrl} cacheKey={value} size={64} />
          ) : undefined
        }
        label={person?.label ?? label}
        percent={percent}
        leading={leading}
        animate={animate}
        onPress={() => openDetails()}
      />
    );
  };

  return (
    <View>
      <View className="mb-1 min-h-11 flex-row flex-wrap items-center justify-between gap-x-3">
        <Text variant="secondary">{votesLine(data.totalVotes)}</Text>
        {data.totalVotes > 0 ? (
          <Button
            variant="link"
            size="sm"
            className="gap-1 px-0"
            onPress={() => openDetails()}
          >
            <Text>Vote details</Text>
            <Icon as={ChevronRight} size={14} strokeWidth={2.6} />
          </Button>
        ) : null}
      </View>

      {layout === "rating" ? (
        data.totalVotes > 0 ? (
          <View className="gap-4">
            <View accessible className="flex-row flex-wrap items-baseline gap-x-2.5">
              <Text
                className="text-[76px] font-bold leading-[80px] tracking-[-3.4px]"
                maxFontSizeMultiplier={1.3}
              >
                {averageOf(data.results)}
              </Text>
              <Text className="text-subtle-foreground">on average</Text>
            </View>
            <View className="gap-2">{highestFirst(bars).map(bar)}</View>
          </View>
        ) : null
      ) : layout === "text" ? (
        <TextAnswers bars={bars} onPress={() => openDetails()} />
      ) : layout === "pairing" ? (
        <View className="gap-2">
          {pairingRows(data.pairingResults).map(({ key, valueCounts }) => {
            const top = topPick(valueCounts, data.totalVotes);
            if (!top) return null;
            const person =
              question.pairing?.keySource === PairingKeySource.Members
                ? personByName(key, people)
                : null;
            return (
              <ResultBar
                key={key}
                left={person ? <UserAvatar {...person} /> : undefined}
                label={person?.label ?? key}
                detail={top.detail}
                percent={top.percent}
                animate={animate}
                onPress={() => openDetails(key)}
              />
            );
          })}
        </View>
      ) : (
        <View className="gap-2">{bars.map(bar)}</View>
      )}
    </View>
  );
}

/** What people wrote, yours first. */
function TextAnswers({ bars, onPress }: { bars: Bar[]; onPress: () => void }) {
  return (
    <View className="gap-2">
      {[...bars]
        .sort((a, b) => Number(b.mine) - Number(a.mine))
        .map(({ label, count }) => (
          <HapticPressable
            key={label}
            role="button"
            accessibilityLabel={label}
            onPress={onPress}
            className="min-h-[60px] flex-row items-center gap-3 rounded-[20px] bg-card px-[18px] py-3.5 active:bg-control"
            style={{ borderCurve: "continuous" }}
          >
            <Text className="flex-1 font-medium">{label}</Text>
            {/* Several people can write the same. */}
            {count > 1 ? <Text className="text-muted-foreground">{count} times</Text> : null}
          </HapticPressable>
        ))}
    </View>
  );
}
