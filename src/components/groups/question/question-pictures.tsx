import { Image } from "expo-image";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { PhotoViewer } from "@/components/groups/rally/photo-viewer";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { choicesOf } from "@/lib/question-state";
import { Answer, usePicks, type VotingProps } from "./answer";
import { usePageSize } from "./use-page-size";

/** Two columns of squares: tap to pick, hold to see one big. */
export function PictureVoting(props: VotingProps) {
  const { isPicked, pick } = usePicks(props);
  const { width } = usePageSize();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const size = (width - 10) / 2;
  const pictures = choicesOf(props.question).map(({ value, label, imageUrl = "" }) => ({
    id: value,
    label,
    uri: imageUrl,
  }));

  return (
    <View className="gap-2.5">
      <View className="flex-row flex-wrap gap-2.5">
        {pictures.map(({ id, label, uri }, index) => {
          const selected = isPicked(id);
          return (
            <Answer
              key={id}
              label={label}
              selected={selected}
              several={props.question.multiSelect}
              onPress={() => pick(id)}
              onLongPress={() => setOpenIndex(index)}
              className="p-1"
            >
              <Thumbnail uri={uri} cacheKey={id} size={size - 8} />
              {selected ? (
                <View className="absolute bottom-3 right-3 size-8 items-center justify-center rounded-full bg-primary">
                  <Icon as={Check} size={18} strokeWidth={2.8} className="text-primary-foreground" />
                </View>
              ) : null}
            </Answer>
          );
        })}
      </View>
      <Text variant="secondary">Hold a picture to see it big</Text>
      <PhotoViewer photos={pictures} openIndex={openIndex} onClose={() => setOpenIndex(null)} />
    </View>
  );
}

/** A square picture. Says so when it doesn't load. */
export function Thumbnail({ uri, cacheKey, size }: { uri: string; cacheKey: string; size: number }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-2xl bg-control"
      style={{ width: size, height: size, borderCurve: "continuous" }}
    >
      {failedUri === uri ? (
        <Text variant="caption" className="px-1 text-center" maxFontSizeMultiplier={1.3}>
          {size > 100 ? "Couldn’t load this picture" : "No picture"}
        </Text>
      ) : (
        <Image
          source={{ uri, cacheKey }}
          style={{ width: size, height: size }}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUri(uri)}
        />
      )}
    </View>
  );
}
