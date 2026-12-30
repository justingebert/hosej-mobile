import { View } from "react-native";
import { StyledImage } from "@/components/ui/styled-image";
import { cn } from "@/lib/utils";

/** One behind the other, for a card on Home. */
export function Pictures({
  pictures,
  max = 3,
}: {
  pictures: { uri: string; cacheKey?: string }[];
  max?: number;
}) {
  if (pictures.length === 0) return null;

  return (
    // The edge around the pictures doesn't count: they line up with text.
    <View className="-m-[2.5px] flex-row">
      {pictures.slice(0, max).map(({ uri, cacheKey }, index) => (
        <View
          key={index}
          className={cn("rounded-[16px] bg-surface p-[2.5px]", index > 0 && "-ml-5")}
          style={{ zIndex: max - index }}
        >
          <StyledImage uri={uri} cacheKey={cacheKey} className="size-[52px] rounded-[14px]" />
        </View>
      ))}
    </View>
  );
}
