import type { ImagePickerOptions } from "expo-image-picker";
import { View } from "react-native";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useRallySubmissions } from "@/lib/api/rally";
import type { RallyDTO } from "@/lib/api/types/rally";
import type { PickedImage } from "@/lib/api/upload";
import { useAuth } from "@/lib/auth/auth-context";
import { textLines } from "@/lib/question-state";
import { collecting, sentLine, taskSize } from "@/lib/rally-state";
import { SinglePhoto } from "./rally-photo";
import { RallyTask } from "./rally-task";

// No cropping and little compression: the photo itself is what people vote on.
const PICKER_OPTIONS: ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7 };

// Close lines, as in the drawing.
const TASK_STYLES = {
  // Android cuts off what hangs below the last line, so it gets some room.
  60: "pb-2 text-[60px] leading-[60px] tracking-[-2.7px]",
  48: "",
  34: "text-[34px] leading-[38px] tracking-[-0.7px]",
  28: "text-[28px] leading-[33px] tracking-[-0.6px]",
};

/** The task, and how many photos are in. */
export function RallyCollecting({
  rally,
  onPick,
}: {
  rally: RallyDTO;
  onPick: (photo: PickedImage) => void;
}) {
  const page = usePageSize();
  const { count, line } = collecting(rally);
  const task = rally.task.trim();
  // 48: the card's own edges.
  const size = taskSize((px) =>
    textLines(task, px * Math.min(page.fontScale, 1.1), page.width - 48)
  );

  return (
    <Card tone="active" className="grow">
      <Text variant="headline" className={`px-1 ${TASK_STYLES[size]}`}>
        {task}
      </Text>
      <View className="mt-auto px-1 pb-[18px] pt-6">
        <Text className="font-semibold">{count}</Text>
        <Text className="text-muted-foreground">{line}</Text>
      </View>
      <PhotoMenu label="Add your photo" options={PICKER_OPTIONS} onPick={onPick}>
        <Button size="lg">
          <Text>Add your photo</Text>
        </Button>
      </PhotoMenu>
    </Card>
  );
}

/** The photo you picked, before it is sent. */
export function RallyCheck({ rally, photo }: { rally: RallyDTO; photo: PickedImage }) {
  return (
    <>
      <RallyTask task={rally.task} />
      <SinglePhoto
        id={photo.uri}
        uri={photo.uri}
        label="Your photo"
        className="mt-1.5 min-h-[280px] grow"
      />
    </>
  );
}

export function RallyCheckBar({
  isSending,
  onSend,
  onPick,
}: {
  isSending: boolean;
  onSend: () => void;
  onPick: (photo: PickedImage) => void;
}) {
  return (
    <BottomBar>
      <Button size="lg" disabled={isSending} onPress={onSend}>
        <Text>{isSending ? "Sending" : "Send this photo"}</Text>
      </Button>
      <PhotoMenu
        label="Pick another one"
        options={PICKER_OPTIONS}
        onPick={onPick}
        disabled={isSending}
        className="mt-2"
      >
        <Button size="lg" variant="secondary" disabled={isSending}>
          <Text>Pick another one</Text>
        </Button>
      </PhotoMenu>
    </BottomBar>
  );
}

/** The task and your photo. There is nothing to do but wait. */
export function RallySent({ rally }: { rally: RallyDTO }) {
  const { user } = useAuth();
  const { data, isPending, isLoadingError, refetch } = useRallySubmissions(rally.groupId, rally._id);
  const mine = data?.find((submission) => submission.userId === user?.id);

  return (
    <Card className="grow">
      <RallyTask task={rally.task} />
      <View className="mb-5 mt-3 px-1">
        <Text className="font-semibold">Your photo is in</Text>
        <Text className="text-muted-foreground">{sentLine(rally)}</Text>
      </View>
      {isPending ? (
        <Skeleton className="min-h-[240px] grow rounded-[32px]" />
      ) : isLoadingError ? (
        <Button variant="link" size="sm" className="self-start px-1" onPress={() => refetch()}>
          <Text>Couldn’t load your photo · Try again</Text>
        </Button>
      ) : mine ? (
        <SinglePhoto
          id={mine._id}
          uri={mine.imageUrl}
          label="Your photo"
          onReload={refetch}
          className="min-h-[240px] grow"
        />
      ) : null}
    </Card>
  );
}
