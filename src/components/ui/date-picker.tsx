import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useUniwind } from "uniwind";

type DatePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
};

/** The system's date picker: the date on a small button that opens a calendar. */
export function DatePicker({ value, onChange, minimumDate }: DatePickerProps) {
  const { theme } = useUniwind();

  return (
    <DateTimePicker
      value={value}
      minimumDate={minimumDate}
      display="compact"
      themeVariant={theme === "dark" ? "dark" : "light"}
      onValueChange={(_event, date) => onChange(date)}
    />
  );
}
