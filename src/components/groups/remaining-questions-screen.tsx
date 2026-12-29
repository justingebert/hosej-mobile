import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import { FillRow } from "@/components/groups/fill-row";
import { BigNumberCard, NumberCard, NumberCards } from "@/components/groups/number-cards";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useGroupStats } from "@/lib/api/stats";
import type { GroupStatsDTO, QuestionPackStatDTO } from "@/lib/api/types/group";
import { useGroupId } from "@/lib/group-id";
import { questionsLeft } from "@/lib/group-stats";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { cn } from "@/lib/utils";

export function RemainingQuestionsScreen() {
  const router = useRouter();
  const groupId = useGroupId();
  const { data, error, isLoadingError, isPending, isRefetching, refetch } = useGroupStats(groupId);
  const pull = usePullToRefresh(refetch);

  return (
    <View className="flex-1 bg-background">
      <Screen
        {...pull}
        contentContainerClassName="gap-2.5 px-5 pb-5 pt-3.5"
      >
        {isPending ? (
          <RemainingSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the questions left"
            error={error}
            onRetry={refetch}
            isRetrying={isRefetching}
          />
        ) : (
          <Remaining stats={data!} />
        )}
      </Screen>
      <BottomBar>
        <Button
          size="lg"
          onPress={() => router.dismissTo(`/groups/${groupId}/create?tab=question` as Href)}
        >
          <Text>Write a question</Text>
        </Button>
      </BottomBar>
    </View>
  );
}

function Remaining({ stats }: { stats: GroupStatsDTO }) {
  const { settings } = stats.group.features.questions;
  const { left, title, enough, fromPacks, own } = questionsLeft(stats, settings);
  const usesPacks = settings.packQuestions !== "never";
  const packs = [...stats.packs].sort((a, b) => b.left - a.left);

  return (
    <>
      {enough ? (
        <BigNumberCard value={left} label={enough} />
      ) : (
        <Card className="min-h-[176px]">
          <Text variant="headline" className="px-1">
            {title}
          </Text>
        </Card>
      )}
      {usesPacks ? (
        <NumberCards>
          <NumberCard value={fromPacks} label="from packs" />
          <NumberCard value={own} label="your own" />
        </NumberCards>
      ) : null}

      {usesPacks && packs.length > 0 ? (
        <View className="mt-[18px] gap-2">
          <Text variant="heading" className="mb-0.5">
            Packs
          </Text>
          {packs.map((pack) => (
            <Pack key={pack.packId} pack={pack} />
          ))}
        </View>
      ) : null}
    </>
  );
}

function Pack({ pack: { name, left, total } }: { pack: QuestionPackStatDTO }) {
  const state = left === 0 ? "All used" : `${left} of ${total} left`;

  return (
    <FillRow
      percent={(left / total) * 100}
      label={`${name}, ${state}`}
      className="min-h-[60px] rounded-[20px] px-[18px] py-2"
    >
      <Text className="flex-1 font-semibold" numberOfLines={2}>
        {name}
      </Text>
      <Text className={cn("shrink text-right", left === 0 && "text-muted-foreground")}>{state}</Text>
    </FillRow>
  );
}

function RemainingSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      <Skeleton className="h-[176px] rounded-[32px]" />
      <NumberCards>
        <Skeleton className="h-[102px] flex-1 rounded-[28px]" />
        <Skeleton className="h-[102px] flex-1 rounded-[28px]" />
      </NumberCards>
      <Skeleton className="mb-1 mt-6 h-5 w-20" />
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-[60px] rounded-[20px]" />
      ))}
    </View>
  );
}
