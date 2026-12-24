import { type Href, useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <Card className="grow">
      <Text variant="headline" className="px-1">
        No Rally right now
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        Start one from the pool, or come up with your own.
      </Text>
      <Button size="lg" disabled={activate.isPending} onPress={start}>
        <Text>Start a Rally</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        className="mt-2"
        onPress={() => router.dismissTo(`/groups/${groupId}/create?tab=rally` as Href)}
      >
        <Text>Write a task</Text>
      </Button>
    </Card>
  );
}
