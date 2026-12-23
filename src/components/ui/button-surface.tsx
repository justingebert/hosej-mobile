import { Button, FilledTonalButton, OutlinedButton, Spacer } from "@expo/ui/jetpack-compose";
import { fillMaxSize, semantics } from "@expo/ui/jetpack-compose/modifiers";
import { StyleSheet } from "react-native";
import { DESTRUCTIVE_FILL } from "./button-colors";
import { NativeHost } from "./native-host";

export type ButtonSurfaceProps = {
  variant: "default" | "destructive" | "outline" | "secondary";
  label: string;
  disabled: boolean;
  onPress: () => void;
};

const COMPONENTS = {
  default: Button,
  destructive: Button,
  outline: OutlinedButton,
  secondary: FilledTonalButton,
};

/** The Material button that fills a `Button` behind its label. */
export function ButtonSurface({ variant, label, disabled, onPress }: ButtonSurfaceProps) {
  const NativeButton = COMPONENTS[variant];
  const containerColor = variant === "destructive" ? DESTRUCTIVE_FILL : undefined;

  return (
    <NativeHost style={StyleSheet.absoluteFill}>
      <NativeButton
        enabled={!disabled}
        onClick={onPress}
        colors={{ containerColor }}
        modifiers={[fillMaxSize(), semantics({ contentDescription: label })]}
      >
        <Spacer />
      </NativeButton>
    </NativeHost>
  );
}
