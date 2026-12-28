import { PageNote } from "@/components/ui/page-note";

type EmptyStateProps = {
  title: string;
  description?: string;
};

/** The single "no content yet" view. Distinct from an error: nothing failed. */
export function EmptyState({ title, description }: EmptyStateProps) {
  return <PageNote title={title} line={description} className="min-h-[280px]" />;
}
