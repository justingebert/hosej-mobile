import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { Ellipsis, X } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  FlatList,
  Modal,
  ScrollView,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { ScopedTheme } from "uniwind";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Selfie } from "@/components/ui/selfie";
import { Text } from "@/components/ui/text";
import { toastConfig } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export type ViewerPhoto = {
  id: string;
  uri: string;
  /** A second photo in its corner. Both are then three to four. */
  selfie?: string;
  /** What a screen reader calls it. */
  label?: string;
  /** Shows the three dots. Leave out for someone's own photo. */
  onReport?: () => void;
};

type PhotoViewerProps<T extends ViewerPhoto> = {
  photos: T[];
  /** null: closed. A number: open on that photo. */
  openIndex: number | null;
  onClose: () => void;
  /** Below the photo, e.g. a button to vote for it. */
  footer?: (photo: T) => ReactNode;
};

/** Photos on the whole screen, always dark. Swipe or tap the small ones to see the others. */
export function PhotoViewer<T extends ViewerPhoto>(props: PhotoViewerProps<T>) {
  return (
    <Modal
      visible={props.openIndex !== null}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={props.onClose}
    >
      <StatusBar style="light" />
      <ScopedTheme theme="dark">
        <Viewer {...props} />
        {/* The app's own messages are behind this window. Gone as soon as it closes,
            or it would swallow the next one while it fades out. */}
        {props.openIndex !== null ? <Toast config={toastConfig} topOffset={60} /> : null}
      </ScopedTheme>
    </Modal>
  );
}

const THUMBNAIL = 64;

// Starts anew each time the window opens.
function Viewer<T extends ViewerPhoto>({ photos, openIndex, onClose, footer }: PhotoViewerProps<T>) {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [index, setIndex] = useState(openIndex ?? 0);
  const [height, setHeight] = useState(0);
  const pages = useRef<FlatList<T>>(null);
  const thumbnails = useRef<ScrollViewInstance>(null);
  const current = photos[index] as T | undefined;

  // The small one of this photo in the middle, as far as the row goes.
  const x = Math.max(0, 16 + THUMBNAIL * (index + 0.5) - width / 2);
  useEffect(() => thumbnails.current?.scrollTo({ x, animated: true }), [x]);

  return (
    <View
      className="flex-1 bg-black"
      style={{ paddingTop: top, paddingBottom: Math.max(bottom, 12) }}
    >
      <View className="h-12 flex-row items-center justify-between px-4">
        <RoundButton icon={X} label="Close" onPress={onClose} />
        {photos.length > 1 ? (
          <Text className="font-semibold" maxFontSizeMultiplier={1.3}>
            {index + 1} of {photos.length}
          </Text>
        ) : null}
        {current?.onReport ? (
          <RoundButton icon={Ellipsis} label="Report this photo" onPress={current.onReport} />
        ) : (
          <View className="size-11" />
        )}
      </View>

      <View
        className="my-5 flex-1"
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
      >
        {height > 0 ? (
          <FlatList
            ref={pages}
            data={photos}
            keyExtractor={({ id }) => id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            // While it moves: the button below is always for the photo you see.
            onScroll={({ nativeEvent }) =>
              setIndex(Math.round(nativeEvent.contentOffset.x / width))
            }
            renderItem={({ item }) => <Page photo={item} width={width} height={height} />}
          />
        ) : null}
      </View>

      {photos.length > 1 ? (
        <ScrollView
          ref={thumbnails}
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3 grow-0"
          contentContainerClassName="grow justify-center px-4"
          onLayout={() => thumbnails.current?.scrollTo({ x, animated: false })}
        >
          {photos.map(({ id, uri, label }, i) => (
            <HapticPressable
              key={id}
              role="button"
              accessibilityLabel={label ?? `Photo ${i + 1}`}
              accessibilityState={{ selected: i === index }}
              onPress={() => {
                setIndex(i);
                pages.current?.scrollToIndex({ index: i, animated: false });
              }}
              className={cn(
                "rounded-[20px] border-2 p-0.5",
                i === index ? "border-white" : "border-transparent opacity-55"
              )}
              style={{ width: THUMBNAIL, height: THUMBNAIL, borderCurve: "continuous" }}
            >
              <View
                className="flex-1 overflow-hidden rounded-[14px] bg-control"
                style={{ borderCurve: "continuous" }}
              >
                <Image source={{ uri, cacheKey: id }} style={{ flex: 1 }} contentFit="cover" />
              </View>
            </HapticPressable>
          ))}
        </ScrollView>
      ) : null}

      {footer && current ? <View className="px-5">{footer(current)}</View> : null}
    </View>
  );
}

function Page({ photo, width, height }: { photo: ViewerPhoto; width: number; height: number }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  return (
    <View className="items-center justify-center" style={{ width, height }}>
      {failedUri === photo.uri ? (
        <Text className="text-muted-foreground">Couldn’t load this photo</Text>
      ) : photo.selfie ? (
        <View
          className="overflow-hidden rounded-[32px] bg-control"
          style={{ ...fitted(width - 12, height), borderCurve: "continuous" }}
          accessible
          accessibilityLabel={photo.label ?? "Photo"}
        >
          <Image
            source={{ uri: photo.uri, cacheKey: photo.id }}
            style={{ flex: 1 }}
            contentFit="cover"
            transition={150}
            onError={() => setFailedUri(photo.uri)}
          />
          <Selfie
            uri={photo.selfie}
            cacheKey={`${photo.id}-selfie`}
            className="left-3.5 top-3.5 w-[28%] rounded-[20px]"
          />
        </View>
      ) : (
        <Image
          source={{ uri: photo.uri, cacheKey: photo.id }}
          style={{ width, height }}
          contentFit="contain"
          transition={150}
          accessible
          accessibilityLabel={photo.label ?? "Photo"}
          onError={() => setFailedUri(photo.uri)}
        />
      )}
    </View>
  );
}

/** The largest three to four that fits. */
function fitted(width: number, height: number) {
  const fits = Math.min(width, height * 0.75);
  return { width: fits, height: fits / 0.75 };
}

/** On a dark page: close, report, flash. */
export function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: typeof X;
  label: string;
  onPress: () => void;
}) {
  return (
    <HapticPressable
      haptic="light"
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="size-11 items-center justify-center rounded-full bg-control active:opacity-70"
    >
      <Icon as={icon} size={21} strokeWidth={2.4} />
    </HapticPressable>
  );
}
