import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api/errors";

type ErrorCardProps = {
  /** What failed, e.g. "Couldn't load your groups". */
  title?: string;
  /** The thrown error. A refusal by the server ("not in this group") is shown as it is. */
  error?: unknown;
  /** Show a retry button when provided. Wire to a query's `refetch`. */
  onRetry?: () => void;
  /** Wire to a query's `isRefetching`. */
  isRetrying?: boolean;
};

/**
 * The single error view for failed queries, where the missing content would
 * have been. For mutation/action errors, prefer a toast over this card.
 */
export function ErrorCard({
  title = "Something went wrong",
  error,
  onRetry,
  isRetrying = false,
}: ErrorCardProps) {
  const refused = error instanceof ApiError && error.status >= 400 && error.status < 500;

  return (
    <Card className="min-h-[280px] grow">
      <Text variant="title" className="px-1 leading-[38px]">
        {title}
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        {refused ? error.message : "Check your connection and try again."}
      </Text>
      {onRetry ? (
        <Button size="lg" disabled={isRetrying} onPress={onRetry}>
          <Text>{isRetrying ? "Trying again" : "Try again"}</Text>
        </Button>
      ) : null}
    </Card>
  );
}
