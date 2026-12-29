import { useState } from "react";
import { View } from "react-native";
import { RallyPhoto } from "@/components/groups/rally/rally-photo";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { Text } from "@/components/ui/text";
import { useGroup } from "@/lib/api/groups";
import type { PhotoboothDTO, PhotoboothPhotoDTO } from "@/lib/api/types/photobooth";
import { useAuth } from "@/lib/auth/auth-context";
import { useReportAction } from "@/lib/moderation";
import { lateLabel, photosInOrder, startedLabel } from "@/lib/photobooth-state";
import { personOf } from "@/lib/question-state";
import { Selfie } from "@/components/ui/selfie";

/** Everyone's photos, two in a row. Tap one to see it big. */
export function PhotoboothPhotos({
  groupId,
  photobooth,
  photos,
  onReload,
}: {
  groupId: string;
  photobooth: PhotoboothDTO;
  photos: PhotoboothPhotoDTO[];
  /** Links to photos run out, so trying again needs new ones. */
  onReload: () => void;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const { data: group } = useGroup(groupId);
  const report = useReportAction();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const members = group?.members ?? [];
  const shown = photosInOrder(photos, userId).map((photo) => {
    const isMine = photo.userId === userId;
    const name = personOf(photo, members, userId).label;
    const late = lateLabel(photo.sentAt, photobooth.startedAt);
    return {
      id: photo._id,
      uri: photo.backUrl,
      selfie: photo.frontUrl,
      name,
      late,
      label: [isMine ? "Your photo" : `Photo by ${name}`, late].filter(Boolean).join(", "),
      onReport: isMine
        ? undefined
        : () =>
            report("photo", {
              targetType: "photoboothPhoto",
              targetId: photo._id,
              reportedUser: photo.userId,
              groupId,
              content: `Photobooth of ${photobooth.startedAt}`,
            }),
    };
  });

  return (
    <>
      <Text className="px-1 text-subtle-foreground">{startedLabel(photobooth.startedAt)}</Text>

      <View className="-mx-[5px] flex-row flex-wrap">
        {shown.map(({ id, uri, selfie, name, late, label }, index) => (
          <View key={id} className="w-1/2 gap-1.5 px-[5px] pb-3">
            <RallyPhoto
              id={id}
              uri={uri}
              label={label}
              onReload={onReload}
              onPress={() => setOpenIndex(index)}
              className="aspect-[3/4] rounded-[28px]"
            >
              <Selfie
                uri={selfie}
                cacheKey={`${id}-selfie`}
                className="left-2.5 top-2.5 w-[32%] rounded-[16px]"
              />
            </RallyPhoto>
            <View className="flex-row flex-wrap items-baseline justify-between gap-x-2 px-1.5">
              <Text className="shrink font-semibold" numberOfLines={1}>
                {name}
              </Text>
              {late ? (
                <Text variant="secondary" className="text-subtle-foreground">
                  {late}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      <PhotoViewer
        photos={shown}
        openIndex={openIndex}
        onClose={() => setOpenIndex(null)}
        footer={({ name, late }) => (
          <View className="flex-row items-baseline justify-between gap-3 pb-1">
            <Text variant="heading" className="shrink" numberOfLines={1}>
              {name}
            </Text>
            {late ? <Text className="text-muted-foreground">{late}</Text> : null}
          </View>
        )}
      />
    </>
  );
}
