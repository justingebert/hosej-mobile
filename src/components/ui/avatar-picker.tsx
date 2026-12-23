import { ActivityIndicator, View } from "react-native";
import type { ImagePickerOptions } from "expo-image-picker";
import { Pencil } from "lucide-react-native";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { Text } from "@/components/ui/text";
import type { PickedImage } from "@/lib/api/upload";

// Square crop, modest quality — same shape the avatar upload has always used.
const PICKER_OPTIONS: ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true, // iOS presents a square crop; aspect is Android-only.
  aspect: [1, 1],
  quality: 0.6,
};

type AvatarPickerProps = {
  /** Image to show: a remote avatarUrl (settings) or a local staged uri (setup). */
  imageUri?: string | null;
  /** Fallback letter shown when there's no image. */
  initial: string;
  /** Disables the trigger and shows a spinner overlay (an in-flight upload). */
  busy?: boolean;
  /** Overrides the avatar size, e.g. "size-28". */
  className?: string;
  alt?: string;
  onPick: (asset: PickedImage) => void;
  onRemove: () => void;
};

/**
 * Avatar with an edit badge; tapping it opens the photo menu. Does no network:
 * the parent decides what to do with the photo (upload now, or stage it).
 */
export function AvatarPicker({
  imageUri,
  initial,
  busy,
  className = "size-20",
  alt = "Profile photo",
  onPick,
  onRemove,
}: AvatarPickerProps) {
  return (
    <PhotoMenu
      label={alt}
      options={PICKER_OPTIONS}
      onPick={onPick}
      onRemove={imageUri ? onRemove : undefined}
      disabled={busy}
      className="self-center"
    >
      <Avatar alt={alt} className={className}>
        {imageUri ? <AvatarImage source={{ uri: imageUri }} /> : null}
        <AvatarFallback>
          <Text className="text-2xl font-bold text-foreground">{initial}</Text>
        </AvatarFallback>
      </Avatar>
      {busy ? (
        <View className="absolute inset-0 items-center justify-center rounded-full bg-black/40">
          <ActivityIndicator color="#fff" />
        </View>
      ) : (
        <View className="absolute bottom-0 right-0 rounded-full border-2 border-background bg-primary p-1.5">
          <Icon as={Pencil} className="size-3.5 text-primary-foreground" />
        </View>
      )}
    </PhotoMenu>
  );
}
