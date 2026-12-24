import { type Href, useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useActivateNextQuestion } from "@/lib/api/questions";
import { toastInfo } from "@/lib/toast";

export function QuestionEmptyGuide({ groupId }: { groupId: string }) {
  const router = useRouter();
  // Open to every member, not just the admin.
  const activate = useActivateNextQuestion(groupId);

  const start = () =>
    activate.mutate(undefined, {
      onSuccess: ({ activated }) => {
        // Takes the place of the hook's own message.
        if (activated === 0) toastInfo("No questions left", "Write one for your group.");
      },
    });

  return (
    <Card className="grow">
      <Text variant="headline" className="px-1">
        No question today
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        Start the next one or write your own.
      </Text>
      <Button size="lg" disabled={activate.isPending} onPress={start}>
        <Text>Start next question</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        className="mt-2"
        onPress={() => router.navigate(`/groups/${groupId}/create?tab=question` as Href)}
      >
        <Text>Write a question</Text>
      </Button>
    </Card>
  );
}
