import { Switch as NativeSwitch } from "@expo/ui";
import { View } from "react-native";
import { NativeHost } from "./native-host";

/** The system's on/off switch. */
export function Switch({
  value,
  onValueChange,
  disabled,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    // Claims the touch, so a pressable row around it doesn't toggle a second time.
    <View onStartShouldSetResponder={() => true}>
      <NativeHost matchContents>
        <NativeSwitch value={value} onValueChange={onValueChange} disabled={disabled} />
      </NativeHost>
    </View>
  );
}
