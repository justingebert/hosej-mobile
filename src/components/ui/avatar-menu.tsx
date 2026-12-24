import type { ImagePickerOptions } from "expo-image-picker";
import type { ComponentProps } from "react";
import { PhotoMenu } from "@/components/ui/photo-menu";

const OPTIONS: ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true, // iOS presents a square crop; aspect is Android-only.
  aspect: [1, 1],
  quality: 0.6,
};

/** `PhotoMenu` for a photo of yourself: cut to a square, and small. */
export function AvatarMenu(props: Omit<ComponentProps<typeof PhotoMenu>, "options">) {
  return <PhotoMenu {...props} options={OPTIONS} />;
}
