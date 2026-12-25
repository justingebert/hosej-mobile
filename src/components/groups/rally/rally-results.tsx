import { useState } from "react";
import { View } from "react-native";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { ResultFill } from "@/components/ui/result-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { StyledImage } from "@/components/ui/styled-image";
import { Text } from "@/components/ui/text";
import { useGroup } from "@/lib/api/groups";
import { useRallySubmissions } from "@/lib/api/rally";
import { RallyStatus, type RallyDTO } from "@/lib/api/types/rally";
import { useAuth } from "@/lib/auth/auth-context";
import { personOf, textLines } from "@/lib/question-state";
import { resultOf } from "@/lib/rally-state";
import { RallyPhoto } from "./rally-photo";
import { RallyTask } from "./rally-task";
import { useReportPhoto } from "./use-report-photo";

/** Who is ahead or has won, and everybody's votes. From here on photos have names. */
export function RallyResults({
  rally,
  animate,
}: {
  rally: RallyDTO;
  /** Fill the bars: right after voting, once. */
  animate: boolean;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const { width, fontScale } = usePageSize(60);
  const { data, isPending, isLoadingError, refetch } = useRallySubmissions(rally.groupId, rally._id);
  const { data: group } = useGroup(rally.groupId);
  const reportPhoto = useReportPhoto(rally);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (isPending) return <ResultsSkeleton />;

  if (isLoadingError) {
    return (
      <Card size="section" className="gap-1.5">
        <RallyTask task={rally.task} />
        <Button variant="link" size="sm" className="self-start px-1" onPress={() => refetch()}>
          <Text>Couldn’t load the results · Try again</Text>
        </Button>
      </Card>
    );
  }

  const { headline, line, winners, rows } = resultOf(
    data.map((submission) => ({
      ...submission,
      label: personOf(submission, group?.members ?? [], userId).label,
    })),
    {
      finished: rally.status === RallyStatus.Results,
      userId,
      members: group?.members,
    }
  );
  const photos = [...winners, ...rows].map((submission) => ({
    id: submission._id,
    uri: submission.imageUrl,
    label: submission.userId === userId ? "Your photo" : `Photo by ${submission.label}`,
    onReport: submission.userId === userId ? undefined : () => reportPhoto(submission),
  }));
  // A name can be one long word, which would break in the middle.
  const fits = textLines(headline, 50 * Math.min(fontScale, 1.1), width - 8) <= 3;

  return (
    <>
      <Card size="section" className="gap-2.5 pt-5">
        <View className="px-1 pb-1">
          <Text variant={fits ? "headline" : "title"}>{headline}</Text>
          <Text className="mt-2 font-semibold">{rally.task.trim()}</Text>
          {line ? <Text className="text-muted-foreground">{line}</Text> : null}
        </View>

        {winners.length === 1 ? (
          <RallyPhoto
            {...photos[0]}
            onPress={() => setOpenIndex(0)}
            onReload={refetch}
            className="h-[250px] rounded-[20px]"
          />
        ) : winners.length > 1 ? (
          <View className="flex-row flex-wrap gap-2.5">
            {winners.map(({ _id, label }, index) => (
              <View key={_id} className="gap-1.5" style={{ width: (width - 10) / 2 }}>
                <RallyPhoto
                  {...photos[index]}
                  onPress={() => setOpenIndex(index)}
                  onReload={refetch}
                  className="h-[176px] rounded-[20px]"
                />
                <Text className="px-1 font-semibold" numberOfLines={1}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {rows.length > 0 ? (
        <Card size="section" className="gap-2">
          {winners.length > 0 ? (
            <Text variant="heading" className="mb-0.5">
              Everyone else
            </Text>
          ) : null}
          {rows.map(({ _id, label, votes, percent }, index) => (
            <ResultRow
              key={_id}
              id={_id}
              uri={photos[winners.length + index].uri}
              label={label}
              votes={votes}
              percent={percent}
              animate={animate}
              onPress={() => setOpenIndex(winners.length + index)}
            />
          ))}
        </Card>
      ) : null}

      <PhotoViewer photos={photos} openIndex={openIndex} onClose={() => setOpenIndex(null)} />
    </>
  );
}

/** Like `ResultBar`, with a photo in front and votes instead of percent. */
function ResultRow({
  id,
  uri,
  label,
  votes,
  percent,
  animate,
  onPress,
}: {
  id: string;
  uri: string;
  label: string;
  votes: string;
  percent: number;
  animate: boolean;
  onPress: () => void;
}) {
  return (
    <HapticPressable
      role="button"
      accessibilityLabel={`${label}, ${votes}`}
      accessibilityHint="Shows the photo big"
      onPress={onPress}
      className="min-h-[72px] flex-row items-center gap-3.5 overflow-hidden rounded-3xl bg-card py-2 pl-2 pr-[18px] active:opacity-80"
      style={{ borderCurve: "continuous" }}
    >
      <ResultFill percent={percent} animate={animate} />
      <StyledImage uri={uri} cacheKey={id} className="size-14 rounded-[18px]" />
      <Text className="flex-1 font-semibold" numberOfLines={1}>
        {label}
      </Text>
      <Text>{votes}</Text>
    </HapticPressable>
  );
}

function ResultsSkeleton() {
  return (
    <Card size="section" accessible accessibilityLabel="Loading" className="gap-2.5 pt-6">
      <Skeleton className="h-[34px] w-[220px]" />
      <Skeleton className="mb-2 h-4 w-[260px]" />
      <Skeleton className="h-[250px] rounded-[20px]" />
    </Card>
  );
}
