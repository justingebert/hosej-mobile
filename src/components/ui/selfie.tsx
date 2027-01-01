import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { cn } from "@/lib/utils";

/** In the corner of the photo it belongs to. `className` is its place, width and corners. */
export function Selfie({
  uri,
  cacheKey,
  className,
}: {
  uri: string;
  cacheKey?: string;
  className?: string;
}) {
  return (
    <View
      pointerEvents="none"
      className={cn("absolute aspect-[3/4] overflow-hidden border-2 border-white bg-control", className)}
      style={{ borderCurve: "continuous" }}
    >
      <Image source={{ uri, cacheKey }} style={{ flex: 1 }} contentFit="cover" />
    </View>
  );
}

/** Both photos, filling their frame. Tap the small one and they change places. */
export function PhotoWithSelfie({
  uri,
  selfie,
  cacheKey,
  label,
  onError,
}: {
  uri: string;
  selfie: string;
  cacheKey?: string;
  /** What a screen reader calls it. */
  label: string;
  onError?: () => void;
}) {
  const [selfieBig, setSelfieBig] = useState(false);
  const outer = { uri, cacheKey };
  const inner = { uri: selfie, cacheKey: cacheKey && `${cacheKey}-selfie` };
  const [big, small] = selfieBig ? [inner, outer] : [outer, inner];

  return (
    <>
      <Image
        source={big}
        style={{ flex: 1 }}
        contentFit="cover"
        transition={150}
        accessible
        accessibilityLabel={selfieBig ? `${label}, selfie` : label}
        onError={onError}
      />
      <HapticPressable
        role="button"
        accessibilityLabel={selfieBig ? "Show the other photo big" : "Show the selfie big"}
        hitSlop={10}
        onPress={() => setSelfieBig(!selfieBig)}
        className="absolute left-3.5 top-3.5 aspect-[3/4] w-[28%] active:opacity-85"
      >
        <Selfie {...small} className="w-full rounded-[20px]" />
      </HapticPressable>
    </>
  );
}
