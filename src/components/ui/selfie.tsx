import { Image } from "expo-image";
import { View } from "react-native";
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
