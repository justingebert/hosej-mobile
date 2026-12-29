export interface PhotoboothPhotoDTO {
  _id: string;
  userId: string;
  username: string;
  backUrl: string;
  frontUrl: string;
  sentAt: string;
}

export interface PhotoboothDTO {
  _id: string;
  startedAt: string;
  closesAt: string;
  /** Ids of everyone who has sent a photo, the first one first. */
  sentBy: string[];
  /** Null until yours is in, or the photobooth is over. The same for `chat`. */
  photos: PhotoboothPhotoDTO[] | null;
  chat: string | null;
}

// GET /api/groups/:groupId/photobooths: the open one, or the latest with photos.
export interface PhotoboothResponseDTO {
  photobooth: PhotoboothDTO | null;
}
