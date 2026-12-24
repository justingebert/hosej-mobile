import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useCSSVariable } from "uniwind";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { Button } from "@/components/ui/button";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { PhotoViewer } from "@/components/ui/photo-viewer";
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
  const { width, fontScale } = usePageSize();
  const { data, isPending, isLoadingError, refetch } = useRallySubmissions(rally.groupId, rally._id);
  const { data: group } = useGroup(rally.groupId);
  const reportPhoto = useReportPhoto(rally);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (isPending) return <ResultsSkeleton />;

  if (isLoadingError) {
    return (
      <View className="gap-1.5">
        <RallyTask task={rally.task} />
        <Button variant="link" size="sm" className="self-start px-1" onPress={() => refetch()}>
          <Text>Couldn’t load the results · Try again</Text>
        </Button>
      </View>
    );
  }

  const { headline, line, winners, rows } = resultOf(
    data.map((submission) => ({
      ...submission,
      label: personOf(submission, group?.members ?? [], userId).label,
    })),
    {
      task: rally.task,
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
    <View className="gap-2.5">
      <View className="gap-1.5 px-1 pb-1.5">
        <Text variant={fits ? "headline" : "title"}>{headline}</Text>
        <Text className="text-muted-foreground">{line}</Text>
      </View>

      {winners.length === 1 ? (
        <RallyPhoto
          {...photos[0]}
          onPress={() => setOpenIndex(0)}
          onReload={refetch}
          className="h-[270px]"
        />
      ) : winners.length > 1 ? (
        <View className="flex-row flex-wrap gap-2.5">
          {winners.map(({ _id, label }, index) => (
            <View key={_id} className="gap-1.5" style={{ width: (width - 10) / 2 }}>
              <RallyPhoto
                {...photos[index]}
                onPress={() => setOpenIndex(index)}
                onReload={refetch}
                className="h-[176px] rounded-[28px]"
              />
              <Text className="px-1 font-semibold" numberOfLines={1}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {rows.length > 0 ? (
        <View className="gap-2">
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
        </View>
      ) : null}

      <PhotoViewer photos={photos} openIndex={openIndex} onClose={() => setOpenIndex(null)} />
    </View>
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
  const backgroundColor = useCSSVariable("--color-fill") as string;
  const width = useSharedValue(animate ? 0 : percent);
  useEffect(() => {
    width.value = withTiming(percent, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [percent, width]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));

  return (
    <HapticPressable
      role="button"
      accessibilityLabel={`${label}, ${votes}`}
      accessibilityHint="Shows the photo big"
      onPress={onPress}
      className="min-h-[72px] flex-row items-center gap-3.5 overflow-hidden rounded-3xl bg-card py-2 pl-2 pr-[18px] active:opacity-80"
      style={{ borderCurve: "continuous" }}
    >
      {/* Its own layer: a width in percent would leave out the row's padding. */}
      <View className="absolute inset-0">
        <Animated.View style={[{ flex: 1, backgroundColor }, fillStyle]} />
      </View>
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
    <View accessible accessibilityLabel="Loading" className="gap-2.5 pt-2">
      <Skeleton className="h-[34px] w-[220px]" />
      <Skeleton className="mb-2 h-4 w-[260px]" />
      <Skeleton className="h-[270px] rounded-[32px]" />
      <Skeleton className="h-[72px] rounded-3xl" />
      <Skeleton className="h-[72px] rounded-3xl" />
    </View>
  );
}
