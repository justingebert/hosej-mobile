import { Button } from "@/components/ui/button";
import { PageNote } from "@/components/ui/page-note";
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
    <PageNote
      title={title}
      line={refused ? error.message : "Check your connection and try again."}
      className="min-h-[280px]"
    >
      {onRetry ? (
        <Button variant="secondary" className="mt-3" disabled={isRetrying} onPress={onRetry}>
          <Text>{isRetrying ? "Trying again" : "Try again"}</Text>
        </Button>
      ) : null}
    </PageNote>
  );
}
