import type { LucideIcon } from "lucide-react-native";
import { useCSSVariable } from "uniwind";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

/**
 * The options every header shares: the system's own header with its back button,
 * in the app's colours. Add `title`, and `HeaderButton`s where a page needs them.
 */
export function useHeaderOptions() {
  const [background, foreground] = useCSSVariable([
    "--color-background",
    "--color-foreground",
  ]) as string[];

  return {
    headerShown: true,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: background },
    headerTintColor: foreground,
    headerTitleAlign: "center",
    headerTitleStyle: { fontSize: 17, fontWeight: "600" },
    headerBackButtonDisplayMode: "minimal",
  } as const;
}

/** An icon in the header. iOS puts it on glass by itself. */
export function HeaderButton({
  icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  /** Read out, because the button shows no text. */
  label: string;
  onPress: () => void;
}) {
  return (
    <Button size="icon" variant="ghost" accessibilityLabel={label} onPress={onPress}>
      <Icon as={icon} size={22} />
    </Button>
  );
}
