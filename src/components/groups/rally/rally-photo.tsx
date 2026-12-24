import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type RallyPhotoProps = {
  id: string;
  uri: string;
  label: string;
  /** Links to photos run out, so trying again needs new ones. */
  onReload?: () => void;
  /** Its size. The photo fills it, so the edges can be cut off: tap to see all of it. */
  className?: string;
};

export function RallyPhoto({
  id,
  uri,
  label,
  onReload,
  className,
  onPress,
  children,
}: RallyPhotoProps & { onPress: () => void; children?: ReactNode }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const failed = failedUri === uri;

  return (
    <HapticPressable
      role="button"
      accessibilityLabel={failed ? `${label}, couldn’t load. Try again` : label}
      accessibilityHint={failed ? undefined : "Shows it big"}
      onPress={failed ? onReload : onPress}
      className={cn(
        "items-center justify-center overflow-hidden rounded-[32px] bg-control active:opacity-85",
        className
      )}
      style={{ borderCurve: "continuous" }}
    >
      {failed ? (
        <Text variant="secondary" className="px-4 text-center">
          Couldn’t load · Try again
        </Text>
      ) : (
        <Image
          source={{ uri, cacheKey: id }}
          style={{ position: "absolute", inset: 0 }}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUri(uri)}
        />
      )}
      {children}
    </HapticPressable>
  );
}

/** Your own photo, on its own. */
export function SinglePhoto(props: RallyPhotoProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <RallyPhoto {...props} onPress={() => setOpen(true)} />
      <PhotoViewer photos={[props]} openIndex={open ? 0 : null} onClose={() => setOpen(false)} />
    </>
  );
}
