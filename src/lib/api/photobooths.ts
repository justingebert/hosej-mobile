import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { haptics } from "@/lib/haptics";
import { POINTS } from "@/lib/points";
import { apiFetch } from "./client";
import type { PhotoboothDTO, PhotoboothResponseDTO } from "./types/photobooth";
import { uploadImage } from "./upload";

export const photoboothKeys = {
  latest: (groupId: string) => ["groups", groupId, "photobooths", "latest"] as const,
  one: (groupId: string, photoboothId: string) =>
    ["groups", groupId, "photobooths", photoboothId] as const,
};

export function useLatestPhotobooth(groupId: string) {
  return useQuery({
    queryKey: photoboothKeys.latest(groupId),
    queryFn: async () => {
      const { photobooth } = await apiFetch<PhotoboothResponseDTO>(`/api/groups/${groupId}/photobooths`);
      return photobooth;
    },
    enabled: !!groupId,
  });
}

/** An old one, from the history. */
export function usePhotobooth(groupId: string, photoboothId: string) {
  return useQuery({
    queryKey: photoboothKeys.one(groupId, photoboothId),
    queryFn: async () => {
      const { photobooth } = await apiFetch<{ photobooth: PhotoboothDTO }>(
        `/api/groups/${groupId}/photobooths/${photoboothId}`
      );
      return photobooth;
    },
    enabled: !!groupId && !!photoboothId,
  });
}

/** Links to photos on this phone. */
export type PhotoboothShot = { back: string; front: string };

// One per person, and there is no way to take it back: a second one is a 409.
export function useSendPhotobooth(groupId: string, photoboothId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ back, front }: PhotoboothShot) => {
      const target = { groupId, entity: "photobooth", entityId: photoboothId, userId };
      const [backKey, frontKey] = await Promise.all(
        [back, front].map((uri) => uploadImage({ uri }, target))
      );
      return apiFetch(`/api/groups/${groupId}/photobooths/${photoboothId}/photos`, {
        method: "POST",
        body: JSON.stringify({ backKey, frontKey }),
      });
    },
    meta: { errorToastTitle: "Couldn’t send your photos", points: POINTS.photobooth },
    onSuccess: () => haptics.success(),
    // Also after an error: it may be over by now, or the answer got lost on the way.
    onSettled: () => queryClient.invalidateQueries({ queryKey: photoboothKeys.latest(groupId) }),
  });
}
