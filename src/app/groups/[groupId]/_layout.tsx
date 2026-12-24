import { type Href, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { getFocusedRouteNameFromRoute } from "expo-router/react-navigation";
import { ChevronLeft, Trophy } from "lucide-react-native";

import { HeaderButton, useHeaderOptions } from "@/components/ui/header";
import { useGroup } from "@/lib/api/groups";
import { GroupIdProvider } from "@/lib/group-id";

export default function GroupLayout() {
  const router = useRouter();
  // Local, not global: the global params lose `groupId` as soon as a link (e.g. an
  // invite) opens another route while this group is still mounted underneath.
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data: group } = useGroup(groupId);
  const headerOptions = useHeaderOptions();

  const tabTitles: Record<string, string> = {
    dashboard: group?.name ?? "",
    history: "History",
    create: "Create",
    stats: "Stats",
    settings: "Settings",
  };

  return (
    <GroupIdProvider groupId={groupId}>
      <Stack
        screenOptions={({ navigation, route }) => ({
          ...headerOptions,
          // A link or a notification opens a page with no Home below it, and then
          // the system shows no back button.
          headerLeft:
            navigation.getState().routes[0].key === route.key
              ? () => (
                  <HeaderButton
                    icon={ChevronLeft}
                    label="Back"
                    onPress={() => router.replace(`/groups/${groupId}/dashboard` as Href)}
                  />
                )
              : undefined,
        })}
      >
        <Stack.Screen
          name="(tabs)"
          options={({ route }) => {
            const tab = getFocusedRouteNameFromRoute(route) ?? "dashboard";
            const hasLeaderboard = tab === "dashboard" || tab === "stats";
            return {
              title: tabTitles[tab],
              headerLeft: () => (
                <HeaderButton
                  icon={ChevronLeft}
                  label="All groups"
                  onPress={() => router.dismissTo("/")}
                />
              ),
              headerRight: hasLeaderboard
                ? () => (
                    <HeaderButton
                      icon={Trophy}
                      label="Leaderboard"
                      onPress={() => router.push(`/groups/${groupId}/leaderboard` as Href)}
                    />
                  )
                : undefined,
            };
          }}
        />
        <Stack.Screen
          name="question"
          options={{ title: "Today’s question", animation: "fade_from_bottom" }}
        />
        <Stack.Screen name="rally" options={{ title: "Rally", animation: "fade_from_bottom" }} />
        <Stack.Screen
          name="jukebox"
          options={{ title: "Jukebox", animation: "fade_from_bottom" }}
        />
        <Stack.Screen name="question/[questionId]/index" options={{ title: "Question" }} />
        <Stack.Screen
          name="question/[questionId]/resultsdetailed"
          options={{ title: "Who voted what" }}
        />
        <Stack.Screen name="leaderboard" options={{ title: "Leaderboard" }} />
        <Stack.Screen name="remaining" options={{ title: "Questions left" }} />
        <Stack.Screen name="people" options={{ title: "People" }} />
      </Stack>
    </GroupIdProvider>
  );
}
