import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLogOut } from "@/components/settings/log-out";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
        <Card className="grow">
          <Text variant="headline" className="px-1">
            Can’t reach HoseJ
          </Text>
          <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
            Check your connection and try again.
          </Text>
          <Button size="lg" disabled={isRetrying} onPress={onRetry}>
            <Text>{isRetrying ? "Trying again" : "Try again"}</Text>
          </Button>
          {/* The only way on when trying again can't succeed. */}
          <Button
            size="lg"
            variant="secondary"
            className="mt-2"
            disabled={isRetrying}
            onPress={logOut}
          >
            <Text>Log out</Text>
          </Button>
        </Card>
      </Screen>
    </View>
  );
}
