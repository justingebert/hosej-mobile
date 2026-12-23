import { useEffect, useState } from "react";
import { View } from "react-native";
import { useGlobalSearchParams } from "expo-router";
import { Segmented } from "@/components/ui/segmented";
import { CreateQuestionScreen } from "@/components/groups/question/create-question-screen";
import { CreateRallyScreen } from "@/components/groups/rally/create-rally-screen";

type CreateTab = "question" | "rally";

/**
 * Both things a member can add to the group's pool. Questions lead because
 * they're the daily habit; rallies are the occasional one.
 *
 * `?tab=rally` selects the rally tab, which is how the rally screen's empty
 * guide links here. It's applied in an effect, not just as the initial state,
 * because the tab screen stays mounted between visits.
 */
const TABS: { label: string; value: CreateTab }[] = [
  { label: "Question", value: "question" },
  { label: "Rally", value: "rally" },
];

export function CreateScreen() {
  const { tab } = useGlobalSearchParams<{ tab?: string }>();
  const [active, setActive] = useState<CreateTab>(tab === "rally" ? "rally" : "question");

  useEffect(() => {
    if (tab === "rally") setActive("rally");
  }, [tab]);

  return (
    <View className="flex-1 bg-background">
      <View className="px-4 py-2">
        <Segmented stretch options={TABS} value={active} onChange={setActive} />
      </View>

      {active === "question" ? <CreateQuestionScreen /> : <CreateRallyScreen />}
    </View>
  );
}
