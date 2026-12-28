import type { ReactNode, Ref } from "react";
import { TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { cn } from "@/lib/utils";

/**
 * The round text field: white on the page, grey on a card. Give it an `accessibilityLabel` when the
 * placeholder doesn't say what belongs in it.
 */
export function Field({
  ref,
  left,
  right,
  multiline = false,
  className,
  inputClassName,
  ...props
}: TextInputProps & {
  ref?: Ref<TextInputInstance>;
  /** Inside the field: a search icon, a clear or send button. */
  left?: ReactNode;
  right?: ReactNode;
  /** The field itself: height, corners, background. */
  className?: string;
  /** The text in it: size and weight. */
  inputClassName?: string;
}) {
  return (
    <View
      className={cn(
        "flex-row items-center gap-2.5 rounded-[28px] bg-card px-[18px]",
        multiline ? "items-end" : "min-h-12",
        className
      )}
      style={{ borderCurve: "continuous" }}
    >
      {left}
      <TextInput
        ref={ref}
        accessibilityLabel={props.placeholder}
        multiline={multiline}
        maxFontSizeMultiplier={2}
        placeholderTextColorClassName="accent-muted-foreground"
        selectionColorClassName="accent-foreground"
        {...props}
        className={cn(
          "min-h-11 flex-1 text-[17px] text-foreground",
          multiline && "py-[11px] align-top",
          inputClassName
        )}
      />
      {right}
    </View>
  );
}
