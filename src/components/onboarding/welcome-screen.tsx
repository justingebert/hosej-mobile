import { useRouter } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

export function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-1 px-5 pt-3.5">
        <Text>The intro will be here.</Text>
      </View>
      <BottomBar>
        <Button size="lg" onPress={() => router.back()}>
          <Text>Close</Text>
        </Button>
      </BottomBar>
    </View>
  );
}
