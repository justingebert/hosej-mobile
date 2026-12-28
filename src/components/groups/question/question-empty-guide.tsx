import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { PageNote } from "@/components/ui/page-note";
import { Text } from "@/components/ui/text";
import { useActivateNextQuestion } from "@/lib/api/questions";
import { toastInfo } from "@/lib/toast";

export function QuestionEmptyGuide({ groupId }: { groupId: string }) {
  return (
    <>
      <PageNote title="No more questions :(" />
      <View>
        <StartButtons groupId={groupId} />
      </View>
    </>
  );
}

/** Also on Home, when there is no question. */
export function StartButtons({ groupId }: { groupId: string }) {
  const router = useRouter();
  // Open to every member, not just the admin.
  const activate = useActivateNextQuestion(groupId);

  const start = () =>
    activate.mutate(undefined, {
      onSuccess: ({ activated }) => {
        if (activated === 0) toastInfo("No questions left", "Write one for your group.");
      },
    });

  return (
    <>
      <Button size="lg" disabled={activate.isPending} onPress={start}>
        <Text>Start next question</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        className="mt-2"
        onPress={() => router.dismissTo(`/groups/${groupId}/create?tab=question` as Href)}
      >
        <Text>Write a question</Text>
      </Button>
    </>
  );
}
