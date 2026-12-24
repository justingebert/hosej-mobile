import type { RallyDTO, RallySubmissionDTO } from "@/lib/api/types/rally";
import { useReportAction } from "@/lib/moderation";

/** Asks first. The question names nobody, because photos have no names while people vote. */
export function useReportPhoto(rally: RallyDTO) {
  const report = useReportAction();

  return ({ _id, userId }: Pick<RallySubmissionDTO, "_id" | "userId">) =>
    report("photo", {
      targetType: "rallySubmission",
      targetId: _id,
      reportedUser: userId,
      groupId: rally.groupId,
      content: `Rally: ${rally.task}`,
    });
}
