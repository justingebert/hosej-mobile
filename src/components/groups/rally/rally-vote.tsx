import { useState } from "react";
import { View } from "react-native";
import { usePageSize } from "@/components/groups/question/use-page-size";
import { Button } from "@/components/ui/button";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useRallySubmissions } from "@/lib/api/rally";
import type { RallyDTO } from "@/lib/api/types/rally";
import { useAuth } from "@/lib/auth/auth-context";
import { votingOrder } from "@/lib/rally-state";
import { RallyPhoto } from "./rally-photo";
import { RallyTask } from "./rally-task";
import { useReportPhoto } from "./use-report-photo";

/** All photos without names or counts: you vote for the photo, not for your friend. */
export function RallyVote({
  rally,
  isSending,
  onVote,
}: {
  rally: RallyDTO;
  isSending: boolean;
  onVote: (submissionId: string) => void;
}) {
  const { user } = useAuth();
  const { width } = usePageSize();
  const { data, isPending, isLoadingError, refetch } = useRallySubmissions(rally.groupId, rally._id);
  const reportPhoto = useReportPhoto(rally);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const photos = votingOrder(data ?? [], user?.id ?? "").map((submission, index) => {
    const mine = submission.userId === user?.id;
    return {
      id: submission._id,
      uri: submission.imageUrl,
      mine,
      label: mine ? "Your photo" : `Photo ${index + 1}`,
      onReport: mine ? undefined : () => reportPhoto(submission),
    };
  });
  const size = { width: (width - 10) / 2, height: 176 };

  return (
    <>
      <View className="gap-1.5 pb-1.5">
        <RallyTask task={rally.task} />
        <Text className="px-1 text-muted-foreground">
          {isSending ? "Sending your vote" : "Tap a photo to see it big. You have one vote."}
        </Text>
      </View>

      {isPending ? (
        <View accessible accessibilityLabel="Loading" className="flex-row flex-wrap gap-2.5">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="rounded-[28px]" style={size} />
          ))}
        </View>
      ) : isLoadingError ? (
        <Button variant="link" size="sm" className="self-start px-1" onPress={() => refetch()}>
          <Text>Couldn’t load the photos · Try again</Text>
        </Button>
      ) : (
        <View className="flex-row flex-wrap gap-2.5">
          {photos.map((photo, index) => (
            <View key={photo.id} style={size}>
              <RallyPhoto
                id={photo.id}
                uri={photo.uri}
                label={photo.label}
                onPress={() => setOpenIndex(index)}
                onReload={refetch}
                className="flex-1 rounded-[28px]"
              >
                {photo.mine ? (
                  <View className="absolute bottom-2.5 left-2.5 min-h-8 justify-center rounded-full bg-black px-3.5">
                    <Text variant="secondary" className="font-semibold text-white">
                      Yours
                    </Text>
                  </View>
                ) : null}
              </RallyPhoto>
            </View>
          ))}
        </View>
      )}

      <PhotoViewer
        photos={photos}
        openIndex={openIndex}
        onClose={() => setOpenIndex(null)}
        footer={({ id, mine }) =>
          mine ? (
            <View className="min-h-[52px] items-center justify-center rounded-full bg-control">
              <Text className="font-semibold">This one’s yours</Text>
            </View>
          ) : (
            <Button
              size="lg"
              disabled={isSending}
              onPress={() => {
                // Closes at once: if it fails, the message is on the page below.
                setOpenIndex(null);
                onVote(id);
              }}
            >
              <Text>Vote for this photo</Text>
            </Button>
          )
        }
      />
    </>
  );
}
