import { Plus } from "lucide-react-native";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";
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

const FADING = ["opacity-100", "opacity-70", "opacity-40"];

/** Where pictures will be. The plus says that the first one can be yours. */
export function EmptyPlaces({ plus = false }: { plus?: boolean }) {
  const color = useCSSVariable("--color-foreground") as string;

  return (
    <View className="-m-[2.5px] flex-row">
      {FADING.map((opacity, index) => (
        <View
          key={opacity}
          className={cn("rounded-[16px] bg-surface p-[2.5px]", index > 0 && "-ml-5")}
          style={{ zIndex: FADING.length - index }}
        >
          <View
            className={cn("size-[52px] items-center justify-center rounded-[14px] bg-control", opacity)}
          >
            {plus && index === 0 ? <Plus size={22} strokeWidth={2.4} color={color} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}
