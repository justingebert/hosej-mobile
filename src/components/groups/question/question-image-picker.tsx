import type { ImagePickerOptions } from "expo-image-picker";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { PhotoMenu } from "@/components/ui/photo-menu";
import { StyledImage } from "@/components/ui/styled-image";
import { Text } from "@/components/ui/text";
import type { PickedImage } from "@/lib/api/upload";

const PICKER_OPTIONS: ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7 };

/** The picture of a new question. It is only uploaded together with the question. */
export function QuestionImagePicker({
  image,
  onChange,
}: {
  image: PickedImage | null;
  onChange: (image: PickedImage | null) => void;
}) {
  const label = image ? "Change picture" : "Add a picture";

  return (
    <PhotoMenu
      label={label}
      options={PICKER_OPTIONS}
      onPick={onChange}
      onRemove={image ? () => onChange(null) : undefined}
      className={image ? undefined : "self-start"}
    >
      <View className="items-start gap-2.5">
        {image ? (
          // Whole, not cropped: this is what the group will see.
          <StyledImage uri={image.uri} contentFit="contain" className="h-44 w-full rounded-[20px]" />
        ) : null}
        <Button variant="secondary" size="sm">
          <Text className="text-[17px] leading-[22px]">{label}</Text>
        </Button>
      </View>
    </PhotoMenu>
  );
}
