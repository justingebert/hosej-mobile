import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLogOut } from "@/components/settings/log-out";
import { Button } from "@/components/ui/button";
import { PageNote } from "@/components/ui/page-note";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";

/** Instead of the whole app, when the server can't be reached at the start. */
export function ConnectionRequiredScreen({
  isRetrying,
  onRetry,
}: {
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const insets = useSafeAreaInsets();
  const logOut = useLogOut();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Screen fill>
        <PageNote title="Can’t reach HoseJ" line="Check your connection and try again." />
        <Button size="lg" disabled={isRetrying} onPress={onRetry}>
          <Text>{isRetrying ? "Trying again" : "Try again"}</Text>
        </Button>
        {/* The only way on when trying again can't succeed. */}
        <Button size="lg" variant="secondary" disabled={isRetrying} onPress={logOut}>
          <Text>Log out</Text>
        </Button>
      </Screen>
    </View>
  );
}
