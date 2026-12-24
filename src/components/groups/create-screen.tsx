import { useGlobalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { CreateQuestionScreen } from "@/components/groups/question/create-question-screen";
import { CreateRallyScreen } from "@/components/groups/rally/create-rally-screen";
import { TabKeyboardSpace } from "@/components/groups/tab-keyboard-space";
import { Screen } from "@/components/ui/screen";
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
  const { tab } = useGlobalSearchParams<{ tab?: string }>();
  const [active, setActive] = useState<CreateTab>("question");

  useEffect(() => {
    if (tab !== "question" && tab !== "rally") return;
    setActive(tab);
    // Used up, so the next link with the same one works again.
    router.setParams({ tab: undefined });
  }, [router, tab]);

  return (
    <View className="flex-1 bg-background">
      <Screen fill avoidKeyboard>
        <Segmented stretch options={TABS} value={active} onChange={setActive} />
        {/* Both stay, so neither forgets what was typed. */}
        <View className={cn("grow gap-2.5", active !== "question" && "hidden")}>
          <CreateQuestionScreen />
        </View>
        <View className={cn("grow gap-2.5", active !== "rally" && "hidden")}>
          <CreateRallyScreen />
        </View>
      </Screen>
      {/* iOS follows the field in use by itself (`avoidKeyboard`), Android once the
          page ends at the keyboard. */}
      {Platform.OS === "android" ? <TabKeyboardSpace /> : null}
    </View>
  );
}
