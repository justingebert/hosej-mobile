import { Slider as NativeSlider } from "@expo/ui";
import { useCSSVariable } from "uniwind";
import { NativeHost } from "./native-host";
import { nativeLabel } from "./native-label";

/** The system's slider, in the app's own colour. */
export function Slider({
  label,
  valueLabel,
  ...props
}: {
  /** Read out only. */
  label: string;
  /** Read out only: the system would say how far it is in percent. */
  valueLabel?: string;
  value: number;
  onValueChange: (value: number) => void;
  min: number;
  max: number;
}) {
  const primary = useCSSVariable("--color-primary") as string;

  return (
    <NativeHost matchContents={{ vertical: true }} seedColor={primary}>
      <NativeSlider {...props} modifiers={nativeLabel(label, valueLabel)} />
    </NativeHost>
  );
}
