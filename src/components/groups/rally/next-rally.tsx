import { type Href, useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { PageNote } from "@/components/ui/page-note";
import { Row, RowGroup } from "@/components/ui/row";
import { Text } from "@/components/ui/text";
import { useActivateRallies } from "@/lib/api/rally";
import type { NextRallyDTO } from "@/lib/api/types/rally";
import { nextRallyDay } from "@/lib/rally-state";
import { toastInfo } from "@/lib/toast";

type NextRallyProps = { groupId: string; next: NextRallyDTO };

function useNextRally(groupId: string) {
  const router = useRouter();
  // Open to every member, not just the admin.
  const activate = useActivateRallies(groupId);

  return {
    isStarting: activate.isPending,
    start: () =>
      activate.mutate(undefined, {
        onSuccess: ({ rallies }) => {
          if (rallies.length === 0) toastInfo("No tasks left", "Write one for your group.");
        },
      }),
    write: () => router.dismissTo(`/groups/${groupId}/create?tab=rally` as Href),
  };
}

/** At the top of a finished Rally: when the next one comes, or how to get one. */
export function NextRallyRow({ groupId, next }: NextRallyProps) {
  const { start, isStarting, write } = useNextRally(groupId);

  return (
    <RowGroup>
      {next?.startsAt ? (
        <Row label="Next Rally" value={nextRallyDay(next.startsAt)} />
      ) : next ? (
        <Row label="Next Rally" className="pr-1.5">
          <Button size="sm" disabled={isStarting} onPress={start}>
            <Text>Start</Text>
          </Button>
        </Row>
      ) : (
        <Row label="No tasks left" className="pr-1.5">
          <Button size="sm" onPress={write}>
            <Text>Write one</Text>
          </Button>
        </Row>
      )}
    </RowGroup>
  );
}

/** The same as a page, when there is no Rally to look back at either. */
export function RallyEmptyGuide({ groupId, next }: NextRallyProps) {
  const { start, isStarting, write } = useNextRally(groupId);
  const canStart = next !== null && next.startsAt === null;

  return (
    <>
      {next?.startsAt ? (
        <PageNote title={`Next Rally ${nextRallyDay(next.startsAt)}`} />
      ) : canStart ? (
        <PageNote title="No Rally right now" />
      ) : (
        <PageNote title="No tasks left" line="Write one for your group." />
      )}
      {canStart ? (
        <Button size="lg" disabled={isStarting} onPress={start}>
          <Text>Start the next Rally</Text>
        </Button>
      ) : null}
      <Button size="lg" variant={next ? "secondary" : "default"} onPress={write}>
        <Text>Write a task</Text>
      </Button>
    </>
  );
}
