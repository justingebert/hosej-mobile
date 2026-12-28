import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useCSSVariable, useUniwind } from "uniwind";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";

type DatePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
};

/** Android's calendar is a dialog that opens as soon as it is on the page. */
export function DatePicker({ value, onChange, minimumDate }: DatePickerProps) {
  const { theme } = useUniwind();
  const primary = useCSSVariable("--color-primary") as string;
  const [open, setOpen] = useState(false);

  return (
    <>
      <HapticPressable
        role="button"
        onPress={() => setOpen(true)}
        className="min-h-11 justify-center rounded-full bg-control px-4"
      >
        <Text>
          {value.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        </Text>
      </HapticPressable>
      {open ? (
        <DateTimePicker
          value={value}
          minimumDate={minimumDate}
          accentColor={primary}
          themeVariant={theme === "dark" ? "dark" : "light"}
          onValueChange={(_event, date) => {
            setOpen(false);
            onChange(date);
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
