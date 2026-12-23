import { Slider as NativeSlider } from "@expo/ui";
import { useCSSVariable } from "uniwind";
import { NativeHost } from "./native-host";

/** The system's slider, in the app's own colour. */
export function Slider(props: {
  value: number;
  onValueChange: (value: number) => void;
  min: number;
  max: number;
}) {
  const primary = useCSSVariable("--color-primary") as string;

  return (
    <NativeHost matchContents={{ vertical: true }} seedColor={primary}>
      <NativeSlider {...props} />
    </NativeHost>
  );
}
