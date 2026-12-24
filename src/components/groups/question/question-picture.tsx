import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";
import { PhotoViewer } from "@/components/groups/rally/photo-viewer";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";
import { usePageSize } from "./use-page-size";

/**
 * The picture that belongs to a question: at most a third of the page high, tap
 * to see all of it.
 */
export function QuestionPicture({
  uri,
  cacheKey,
  onRetry,
}: {
  uri: string;
  cacheKey: string;
  /** Links to pictures run out, so trying again needs a new one. */
  onRetry: () => void;
}) {
  const { width, height } = usePageSize();
  const [ratio, setRatio] = useState(16 / 9);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  if (failedUri === uri) {
    return (
      <HapticPressable
        role="button"
        onPress={onRetry}
        className="min-h-14 justify-center rounded-[20px] bg-card px-[18px] py-[11px] active:bg-control"
        style={{ borderCurve: "continuous" }}
      >
        <Text className="text-muted-foreground">Couldn’t load the picture · Try again</Text>
      </HapticPressable>
    );
  }

  return (
    <View>
      <HapticPressable
        role="button"
        accessibilityLabel="Picture for the question"
        accessibilityHint="Shows it big"
        onPress={() => setOpen(true)}
        className="overflow-hidden rounded-[28px] bg-card active:opacity-85"
        style={{ borderCurve: "continuous", height: Math.min(width / ratio, height / 3) }}
      >
        <Image
          source={{ uri, cacheKey }}
          style={{ flex: 1 }}
          contentFit="cover"
          transition={150}
          onLoad={({ source }) => setRatio(source.width / source.height)}
          onError={() => setFailedUri(uri)}
        />
      </HapticPressable>
      <PhotoViewer
        photos={[{ id: cacheKey, uri }]}
        openIndex={open ? 0 : null}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}
