export const GROUP_LANGUAGES = ["de", "en"] as const;
export type GroupLanguage = (typeof GROUP_LANGUAGES)[number];

export interface FeatureSeenAtDTO {
  question: string | null;
  rally: string | null;
  jukebox: string | null;
  photobooth?: string | null;
}

export interface GroupMemberDTO {
  user: string;
  name: string;
  points: number;
  streak: number;
  lastPointDate: string | null;
  joinedAt: string;
  lastSeenAt: FeatureSeenAtDTO;
  avatarUrl?: string;
  lastOnline?: string;
}

// Every group runs every feature — these carry settings only, no on/off flag.
export interface GroupQuestionsFeatureDTO {
  settings: {
    /** How many open each day, 1 to 3. */
    questionCount: number;
    lastQuestionDate: string | null;
    packs: string[];
  };
}

export interface GroupRalliesFeatureDTO {
  settings: {
    /** Days from one start to the next. Null: only by hand. */
    everyDays: number | null;
    packs?: string[];
  };
}

export interface GroupJukeboxFeatureDTO {
  settings: {
    concurrent: string[];
    activationDays: number[];
  };
}

export interface GroupPhotoboothFeatureDTO {
  settings: {
    /** From 0, off, to 7, daily. */
    perWeek: number;
  };
}

export interface GroupFeaturesDTO {
  questions: GroupQuestionsFeatureDTO;
  rallies: GroupRalliesFeatureDTO;
  jukebox: GroupJukeboxFeatureDTO;
  /** Missing in a group that was saved on the phone before there were any. */
  photobooth?: GroupPhotoboothFeatureDTO;
}

export interface GroupDTO {
  _id: string;
  name: string;
  admin: string;
  language: GroupLanguage;
  members: GroupMemberDTO[];
  features: GroupFeaturesDTO;
  createdAt: string;
}

export interface GroupWithAdminDTO extends GroupDTO {
  userIsAdmin: boolean;
}

export interface GroupListResponseDTO {
  groups: GroupDTO[];
}

export interface CreateGroupInput {
  name: string;
  language?: GroupLanguage;
}

// POST /api/invites/:code — join by invite code (idempotent).
export interface JoinByCodeResponseDTO {
  group: GroupDTO;
}

// GET /api/invites/:code — public preview; never leaks the groupId.
export interface InvitePreviewDTO {
  name: string;
  memberCount: number;
}

// GET /api/groups/:groupId/invite and POST .../invite/reset.
export interface GroupInviteDTO {
  code: string;
}

// Body for PUT /api/groups/:groupId. The server merges one settings key at a
// time (`applyFeatureUpdates` does `group.set("features.x.settings.y", value)`)
// and its Zod schema is `.partial()` at both the feature and the settings
// level — so send only the keys you're changing. Sending a whole feature writes
// back stale siblings; see useUpdateGroup.
export type GroupFeaturesPatch = {
  [K in keyof GroupFeaturesDTO]?: {
    settings?: Partial<NonNullable<GroupFeaturesDTO[K]>["settings"]>;
  };
};

export interface UpdateGroupInput {
  name?: string;
  features?: GroupFeaturesPatch;
}

export type PackType = "question" | "rally";

// GET /api/groups/:groupId/question-packs?type= — the packs of one kind visible to this group
// (active ones in the group's language, plus any already added), each flagged
// with whether it's in use. Readable by any member; only an admin can POST.
export interface GroupPackDTO {
  packId: string;
  name: string;
  description: string;
  category: string;
  /** How many questions, or tasks in a Rally pack. */
  questionCount: number;
  added: boolean;
}

export interface QuestionPackStatDTO {
  packId: string;
  name: string;
  total: number;
  used: number;
  left: number;
}

// GET /api/groups/:groupId/stats — only the fields the mobile stats screen
// renders. The endpoint returns a few more Rally and Jukebox numbers.
export interface GroupStatsDTO {
  questionsUsedCount: number;
  questionsLeftCount: number;
  questionsByType: { _id: string; count: number }[];
  questionsByUser: { username: string; count: number }[];
  selfCreatedUsedCount: number;
  selfCreatedLeftCount: number;
  packQuestionsUsedCount: number;
  packQuestionsLeftCount: number;
  packs: QuestionPackStatDTO[];
  group: Pick<GroupDTO, "features">;
  /** Clear wins only: no ties, no Rallies without votes. Most wins first. */
  rallyWins: { username: string; wins: number }[];
  messagesCount: number;
}
