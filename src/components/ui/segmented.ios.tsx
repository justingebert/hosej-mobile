import { Picker, Text } from "@expo/ui/swift-ui";
import {
  disabled as disabledModifier,
  fixedSize,
  pickerStyle,
  tag,
} from "@expo/ui/swift-ui/modifiers";
import { NativeHost } from "./native-host";
import type { SegmentedProps } from "./segmented";

/** The system's segmented control: one choice out of a few short ones. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  stretch = false,
  disabled = false,
}: SegmentedProps<T>) {
  return (
    <NativeHost matchContents={stretch ? { vertical: true } : true}>
      <Picker
        selection={value}
        onSelectionChange={(next) => onChange(next as T)}
        modifiers={[
          pickerStyle("segmented"),
          disabledModifier(disabled),
          ...(stretch ? [] : [fixedSize()]),
        ]}
      >
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </NativeHost>
  );
}
