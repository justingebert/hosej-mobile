import { Switch as NativeSwitch } from "@expo/ui";
import { View } from "react-native";
import { NativeHost } from "./native-host";
import { nativeLabel } from "./native-label";

/** The system's on/off switch. */
export function Switch({
  label,
  value,
  onValueChange,
  disabled,
}: {
  /** Read out only: the visible text stands next to it. */
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    // Claims the touch, so a pressable row around it doesn't toggle a second time.
    <View onStartShouldSetResponder={() => true}>
      <NativeHost matchContents>
        <NativeSwitch
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          modifiers={nativeLabel(label)}
        />
      </NativeHost>
    </View>
  );
}
