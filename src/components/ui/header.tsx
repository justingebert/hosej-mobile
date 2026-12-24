import { ArrowLeft, ChevronLeft, type LucideIcon } from "lucide-react-native";
import { Platform } from "react-native";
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
    // Read out only. Otherwise it is the name of the route: "groups/[groupId]".
    headerBackTitle: "Back",
  } as const;
}

type HeaderButtonProps = {
  /** Read out, because the button shows no text. */
  label: string;
  onPress: () => void;
};

/** An icon in the header. iOS puts it on glass by itself. */
export function HeaderButton({
  icon,
  size = 22,
  label,
  onPress,
}: HeaderButtonProps & { icon: LucideIcon; size?: number }) {
  return (
    <Button
      size="icon"
      variant="ghost"
      accessibilityLabel={label}
      onPress={onPress}
      // The glass adds the rest, up to a circle of 44.
      className={Platform.OS === "ios" ? "w-9" : undefined}
      hitSlop={4}
    >
      <Icon as={icon} size={size} />
    </Button>
  );
}

/** Looks like the system's back button, for pages where that has nowhere to go. */
export function HeaderBackButton(props: HeaderButtonProps) {
  return Platform.OS === "ios" ? (
    <HeaderButton icon={ChevronLeft} size={30} {...props} />
  ) : (
    <HeaderButton icon={ArrowLeft} size={24} {...props} />
  );
}
