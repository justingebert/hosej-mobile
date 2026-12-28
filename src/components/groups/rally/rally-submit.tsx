import type { ImagePickerOptions } from "expo-image-picker";
import { Camera } from "lucide-react-native";
import { View } from "react-native";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useRallySubmissions } from "@/lib/api/rally";
import { RallyStatus, type RallyDTO } from "@/lib/api/types/rally";
import type { PickedImage } from "@/lib/api/upload";
import { useAuth } from "@/lib/auth/auth-context";
import { votingStarts } from "@/lib/rally-state";
import { SinglePhoto } from "./rally-photo";
import { RallyTask } from "./rally-task";
import { TimeLeft } from "./time-left";

// No cropping and little compression: the photo itself is what people vote on.
const PICKER_OPTIONS: ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7 };

/** The task, the time, and the place where your photo goes. */
export function RallyCollecting({ rally }: { rally: RallyDTO }) {
  return (
    <>
      <RallyTask task={rally.task} />
      <View className="my-1.5">
        <TimeLeft rally={rally} />
      </View>
      <Card className="min-h-[240px] grow items-center justify-center gap-3 px-10">
        <Icon as={Camera} size={44} strokeWidth={1.6} className="text-subtle-foreground" />
        <Text className="text-center text-subtle-foreground">
          You’ll see the others’ photos once voting starts.
        </Text>
      </Card>
    </>
  );
}

export function RallyCollectingBar({ onPick }: { onPick: (photo: PickedImage) => void }) {
  return (
    <BottomBar>
      <PhotoMenu label="Add your photo" options={PICKER_OPTIONS} onPick={onPick}>
        <Button size="lg">
          <Text>Add your photo</Text>
        </Button>
      </PhotoMenu>
    </BottomBar>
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
  const isCollecting = rally.status === RallyStatus.Submission;

  return (
    <>
      <RallyTask task={rally.task} />
      <View className="my-1.5">
        {isCollecting ? (
          <TimeLeft rally={rally} />
        ) : (
          <Text className="text-subtle-foreground">
            Nobody else sent one. The others can vote for it now.
          </Text>
        )}
      </View>
      {isPending ? (
        <Skeleton className="min-h-[240px] grow rounded-[32px]" />
      ) : isLoadingError ? (
        <Button variant="link" size="sm" className="self-start px-0" onPress={() => refetch()}>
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
      {isCollecting ? (
        <Text className="pb-1 pt-1.5 text-center text-subtle-foreground">
          {votingStarts(rally)}
        </Text>
      ) : null}
    </>
  );
}
