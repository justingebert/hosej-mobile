import { type Href, useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { PageNote } from "@/components/ui/page-note";
import { Text } from "@/components/ui/text";
import { useActivateRallies } from "@/lib/api/rally";
import { toastInfo } from "@/lib/toast";

export function RallyEmptyGuide({ groupId }: { groupId: string }) {
  const router = useRouter();
  // Open to every member, not just the admin.
  const activate = useActivateRallies(groupId);

  const start = () =>
    activate.mutate(undefined, {
      onSuccess: ({ rallies }) => {
        if (rallies.length === 0) toastInfo("No Rallies left", "Write a task for your group.");
      },
    });

  return (
    <>
      <PageNote title="No Rally right now" />
      <Button size="lg" disabled={activate.isPending} onPress={start}>
        <Text>Start a Rally</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        onPress={() => router.dismissTo(`/groups/${groupId}/create?tab=rally` as Href)}
      >
        <Text>Write a task</Text>
      </Button>
    </>
  );
}
