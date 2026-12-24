import { ActivityIndicator, View } from "react-native";
import type { ImagePickerOptions } from "expo-image-picker";
import { Pencil } from "lucide-react-native";
import { Icon } from "@/components/ui/icon";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PickedImage } from "@/lib/api/upload";

// Square crop, modest quality — same shape the avatar upload has always used.
const PICKER_OPTIONS: ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true, // iOS presents a square crop; aspect is Android-only.
  aspect: [1, 1],
  quality: 0.6,
};

type AvatarPickerProps = {
  /** Whose photo: the same colour and initial as everywhere when there is none. */
  id: string | null;
  name: string;
  /** Image to show: a remote avatarUrl (settings) or a local staged uri (setup). */
  imageUri?: string | null;
  /** Disables the trigger and shows a spinner overlay (an in-flight upload). */
  busy?: boolean;
  size?: number;
  alt?: string;
  onPick: (asset: PickedImage) => void;
  onRemove: () => void;
};

/**
 * Avatar with an edit badge; tapping it opens the photo menu. Does no network:
 * the parent decides what to do with the photo (upload now, or stage it).
 */
export function AvatarPicker({
  id,
  name,
  imageUri,
  busy,
  size = 88,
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
      <UserAvatar id={id} name={name} avatarUrl={imageUri ?? undefined} size={size} />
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
