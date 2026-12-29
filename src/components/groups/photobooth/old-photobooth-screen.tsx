import { useLocalSearchParams } from "expo-router";
import { ChatMessages } from "@/components/chat/chat";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { usePhotobooth } from "@/lib/api/photobooths";
import { useGroupId } from "@/lib/group-id";
import { PhotoboothSkeleton } from "./group-photobooth-screen";
import { PhotoboothPhotos } from "./photobooth-photos";

/** An old Photobooth from History: everything can be read, nothing changed. */
export function OldPhotoboothScreen() {
  const groupId = useGroupId();
  const { photoboothId } = useLocalSearchParams<{ photoboothId: string }>();
  const {
    data: photobooth,
    error,
    isLoadingError,
    isPending,
    refetch,
  } = usePhotobooth(groupId, photoboothId);
  const { refreshing, refresh } = useRefresh(groupId);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} contentContainerClassName="grow gap-3 px-5 pt-3.5">
      {isPending ? (
        <PhotoboothSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load this Photobooth"
          error={error}
          onRetry={refresh}
          isRetrying={refreshing}
        />
      ) : (
        <>
          <PhotoboothPhotos
            groupId={groupId}
            photobooth={photobooth}
            photos={photobooth.photos ?? []}
            onReload={refetch}
          />
          {photobooth.chat ? <ChatMessages groupId={groupId} chatId={photobooth.chat} /> : null}
        </>
      )}
    </Screen>
  );
}
