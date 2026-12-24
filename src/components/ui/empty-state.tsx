import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";

type EmptyStateProps = {
  title: string;
  description?: string;
};

/** The single "no content yet" view. Distinct from an error: nothing failed. */
export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <Card className="min-h-[280px] grow">
      <Text variant="headline" className="px-1">
        {title}
      </Text>
      {description ? (
        <Text className="mt-auto px-1 pb-1 pt-6 text-muted-foreground">{description}</Text>
      ) : null}
    </Card>
  );
}
