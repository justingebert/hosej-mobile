import { Text } from "@/components/ui/text";

/** The task above photos. The longest ones have 300 letters. */
export function RallyTask({ task }: { task: string }) {
  return (
    <Text variant={task.length > 160 ? "heading" : "question"} className="px-1">
      {task.trim()}
    </Text>
  );
}
