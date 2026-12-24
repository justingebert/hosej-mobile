import { useGlobalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CreateQuestionScreen } from "@/components/groups/question/create-question-screen";
import { CreateRallyScreen } from "@/components/groups/rally/create-rally-screen";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

type CreateTab = "question" | "rally";

const TABS: { label: string; value: CreateTab }[] = [
  { label: "Question", value: "question" },
  { label: "Rally", value: "rally" },
];

/** `?tab=rally` or `?tab=question` opens that side, also when the page is still open from before. */
export function CreateScreen() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { tab } = useGlobalSearchParams<{ tab?: string }>();
  const [active, setActive] = useState<CreateTab>("question");

  useEffect(() => {
    if (tab !== "question" && tab !== "rally") return;
    setActive(tab);
    // Used up, so the next link with the same one works again.
    router.setParams({ tab: undefined });
  }, [router, tab]);

  return (
    // Not `Screen`: that one doesn't follow the next field while the keyboard is
    // already open, and not at all on Android.
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom + 10 }}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <View className="grow gap-2.5 px-5 pt-3.5">
        <Segmented stretch options={TABS} value={active} onChange={setActive} />
        {/* Both stay, so neither forgets what was typed. */}
        <View className={cn("grow gap-2.5", active !== "question" && "hidden")}>
          <CreateQuestionScreen />
        </View>
        <View className={cn("grow gap-2.5", active !== "rally" && "hidden")}>
          <CreateRallyScreen />
        </View>
      </View>
    </KeyboardAwareScrollView>
  );
}
