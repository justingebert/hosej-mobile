import { X } from "lucide-react-native";
import { useRef } from "react";
import { Keyboard, TextInput, View, type TextInputInstance } from "react-native";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { RowGroup } from "@/components/ui/row";
import { Text } from "@/components/ui/text";
import { withoutItem } from "@/lib/question-draft";

/** A card with one field per answer. The return key goes on to the next one. */
export function AnswerFields({
  name,
  add,
  items,
  onChange,
}: {
  /** What one of them is called: "Answer". */
  name: string;
  /** The last row: "Add an answer". */
  add: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const fields = useRef<(TextInputInstance | null)[]>([]);
  const focusNew = useRef(false);

  const addField = () => {
    focusNew.current = true;
    onChange([...items, ""]);
  };

  const next = (index: number) => {
    if (index < items.length - 1) fields.current[index + 1]?.focus();
    else if (items[index].trim()) addField();
    else Keyboard.dismiss();
  };

  return (
    <RowGroup>
      {items.map((item, index) => (
        <View key={index} className="min-h-[52px] flex-row items-center pl-5 pr-2">
          <TextInput
            ref={(field) => {
              fields.current[index] = field;
            }}
            // A new field takes the cursor once it is on the screen, or the page
            // doesn't know where to scroll to.
            onLayout={() => {
              if (!focusNew.current || index < items.length - 1) return;
              focusNew.current = false;
              requestAnimationFrame(() => fields.current[index]?.focus());
            }}
            value={item}
            onChangeText={(text) => onChange(items.map((old, i) => (i === index ? text : old)))}
            placeholder={`${name} ${index + 1}`}
            accessibilityLabel={`${name} ${index + 1}`}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => next(index)}
            maxFontSizeMultiplier={2}
            placeholderTextColorClassName="accent-muted-foreground"
            selectionColorClassName="accent-foreground"
            className="min-h-11 flex-1 px-0 text-[17px] font-semibold text-foreground"
          />
          {item || items.length > 2 ? (
            <HapticPressable
              role="button"
              accessibilityLabel={`Remove ${name.toLowerCase()} ${index + 1}`}
              onPress={() => onChange(withoutItem(items, index))}
              className="size-11 items-center justify-center active:opacity-50"
            >
              <Icon as={X} size={18} strokeWidth={2.4} className="text-muted-foreground" />
            </HapticPressable>
          ) : null}
        </View>
      ))}
      <HapticPressable
        role="button"
        onPress={addField}
        className="min-h-[52px] justify-center px-5 py-2 active:bg-control"
      >
        <Text className="font-semibold text-muted-foreground">{add}</Text>
      </HapticPressable>
    </RowGroup>
  );
}
