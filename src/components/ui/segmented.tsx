import {
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
} from "@expo/ui/jetpack-compose";
import { useCSSVariable } from "uniwind";
import { haptics } from "@/lib/haptics";
import { NativeHost } from "./native-host";

export type SegmentedProps<T extends string> = {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  // Equal-width segments filling the row, for a control on its own line.
  // Without it the control is as wide as its labels.
  stretch?: boolean;
  // Read-only: the selection still reads, taps do nothing.
  disabled?: boolean;
};

/** The system's segmented control: one choice out of a few short ones. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  stretch = false,
  disabled = false,
}: SegmentedProps<T>) {
  const [activeContainerColor, activeContentColor] = useCSSVariable([
    "--color-primary",
    "--color-primary-foreground",
  ]) as string[];

  const select = (next: T) => {
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };

  return (
    <NativeHost matchContents={stretch ? { vertical: true } : true}>
      <SingleChoiceSegmentedButtonRow>
        {options.map((option) => (
          <SegmentedButton
            key={option.value}
            selected={option.value === value}
            enabled={!disabled}
            colors={{ activeContainerColor, activeContentColor }}
            onClick={() => select(option.value)}
          >
            <SegmentedButton.Label>
              <Text maxLines={1}>{option.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </NativeHost>
  );
}
