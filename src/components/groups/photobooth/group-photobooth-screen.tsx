import { type Href, Stack, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { ChatComposer, ChatMessages } from "@/components/chat/chat";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkFeatureSeen } from "@/lib/api/activity";
import { useLatestPhotobooth } from "@/lib/api/photobooths";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { needsYou } from "@/lib/photobooth-state";
import { PhotoboothCamera } from "./photobooth-camera";
import { PhotoboothPhotos } from "./photobooth-photos";

/** The camera while your photo is missing, then everyone's photos and the chat. */
export function GroupPhotoboothScreen() {
  const groupId = useGroupId();
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const scrollRef = useRef<ScrollViewInstance>(null);
  useMarkFeatureSeen(groupId, "photobooth");

  const { data: photobooth, error, isPending, isLoadingError, refetch } = useLatestPhotobooth(groupId);
  const { refreshing, refresh } = useRefresh(groupId);

  const showLatest = useCallback(() => {
    // Let the page get shorter above the keyboard before scrolling.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, []);

  if (photobooth && needsYou(photobooth, userId)) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <PhotoboothCamera
          key={photobooth._id}
          groupId={groupId}
          photoboothId={photobooth._id}
          userId={userId}
          onClose={() =>
            router.canGoBack()
              ? router.back()
              : router.replace(`/groups/${groupId}/dashboard` as Href)
          }
        />
      </>
    );
  }

  const chatId = photobooth?.chat;

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: true }} />
      <Screen
        ref={scrollRef}
        fill={!chatId}
        onRefresh={refresh}
        refreshing={refreshing}
        contentContainerClassName={chatId ? "grow gap-3 px-5 pt-3.5" : undefined}
      >
        {isPending ? (
          <PhotoboothSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the Photobooth"
            error={error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : !photobooth?.photos ? (
          <EmptyState
            title="No Photobooth yet"
            description="It comes at a surprise time, for everyone at once."
          />
        ) : (
          <PhotoboothPhotos
            groupId={groupId}
            photobooth={photobooth}
            photos={photobooth.photos}
            onReload={refetch}
          />
        )}
        {chatId ? (
          <ChatMessages key={chatId} groupId={groupId} chatId={chatId} onShowLatest={showLatest} />
        ) : null}
      </Screen>
      {chatId ? (
        <ChatComposer key={chatId} groupId={groupId} chatId={chatId} onShowLatest={showLatest} />
      ) : null}
    </View>
  );
}

export function PhotoboothSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="gap-2.5">
      <Skeleton className="mb-1 h-4 w-[110px]" />
      <View className="flex-row gap-2.5">
        <Skeleton className="aspect-[3/4] flex-1 rounded-[28px]" />
        <Skeleton className="aspect-[3/4] flex-1 rounded-[28px]" />
      </View>
    </View>
  );
}
