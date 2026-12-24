// GET /api/groups/:groupId/chats/:chatId returns the chat with each message's
// `user` populated — but only the fields below are ever read. An author who
// deleted their account has `deletedAt`; very old ones are null.
//
// POST .../messages returns the *raw* new message (user is just the id string).
// We never read that shape: sends are appended optimistically from the current
// auth user (see useAddMessage), mirroring the web app.

export interface ChatMessageUserDTO {
  _id: string;
  username: string;
  deletedAt?: string | null;
}

export interface ChatMessageDTO {
  user: ChatMessageUserDTO | null;
  message: string;
  createdAt: string;
}

export interface ChatDTO {
  _id: string;
  group: string;
  entity: string;
  entityModel: "Question" | "Rally" | "Jukebox";
  messages: ChatMessageDTO[];
  createdAt: string;
}
