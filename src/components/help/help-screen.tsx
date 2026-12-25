import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { clearOnboardingSeen } from "@/lib/onboarding";
import { toastSuccess } from "@/lib/toast";

/** What the intro leaves out. */
const TOPICS = [
  {
    title: "Points",
    text: "You get 1 point for every vote, 2 for a photo in a Rally and 3 for writing a question or starting a Rally. The trophy at the top of a group shows who has the most, and how many days in a row everyone has been there.",
  },
  {
    title: "Old questions",
    text: "History has every question your group has had, with its results and its chat. You can search it, and filter by kind or by who wrote the question.",
  },
  {
    title: "Stats",
    text: "How long your group has been going, who writes the questions, and how many are left.",
  },
  {
    title: "Something that doesn’t belong there",
    text: "Hold a message to report it. For a photo or a person, use the three dots.",
  },
];

export function HelpScreen() {
  return (
    <Screen contentContainerClassName="gap-2.5 px-5 pb-10 pt-3.5">
      {TOPICS.map(({ title, text }) => (
        <Card key={title} size="small" className="gap-1.5">
          <Text variant="heading">{title}</Text>
          <Text className="text-muted-foreground">{text}</Text>
        </Card>
      ))}

      {__DEV__ ? (
        <Button
          variant="secondary"
          onPress={() =>
            void clearOnboardingSeen().then(() =>
              toastSuccess("The intro is unseen again", "Reload the app and it opens by itself")
            )
          }
        >
          <Text>Forget the intro (dev)</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
