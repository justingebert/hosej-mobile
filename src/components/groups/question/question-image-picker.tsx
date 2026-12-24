import type { ImagePickerOptions } from "expo-image-picker";
import { ImagePlus } from "lucide-react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { Text } from "@/components/ui/text";
import type { PickedImage } from "@/lib/api/upload";
import { AspectImage } from "@/components/ui/aspect-image";

// No cropping — an attached image is illustration for the prompt, whatever its
// shape. Quality matches the rally upload.
const PICKER_OPTIONS: ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.7,
};

/**
 * Optional image attached to a new question (the web app's "Add image"). Stages
 * the pick only — the upload happens on submit, inside the create mutation.
 */
export function QuestionImagePicker({
  image,
  onChange,
}: {
  image: PickedImage | null;
  onChange: (image: PickedImage | null) => void;
}) {
  return (
    <PhotoMenu
      label={image ? "Change attached image" : "Add image"}
      options={PICKER_OPTIONS}
      onPick={onChange}
      onRemove={image ? () => onChange(null) : undefined}
    >
      {image ? (
        // No height cap: `maxHeight` next to AspectImage's `aspectRatio` makes
        // Yoga shrink the width back to keep the ratio, so a portrait photo
        // rendered narrower than the form. Tall photos just scroll.
        <AspectImage uri={image.uri} className="rounded-xl" />
      ) : (
        <Button variant="outline">
          <Icon as={ImagePlus} className="size-4" />
          <Text>Add image</Text>
        </Button>
      )}
    </PhotoMenu>
  );
}
