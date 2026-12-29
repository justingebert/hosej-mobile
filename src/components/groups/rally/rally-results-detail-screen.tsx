import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Thumbnail } from "@/components/groups/question/question-pictures";
import {
  AnswerCard,
  DetailSkeleton,
  NoVotes,
  PersonRow,
} from "@/components/groups/question/question-results-detail-screen";
import { useRefresh } from "@/components/groups/question/use-refresh";
import { ErrorCard } from "@/components/ui/error-card";
import { RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { useGroup } from "@/lib/api/groups";
import { useRallySubmissions } from "@/lib/api/rally";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { answersByPerson, personOf, votersOf } from "@/lib/question-state";
import { votesByPhoto } from "@/lib/rally-state";

const VIEWS: { label: string; value: "photo" | "person" }[] = [
  { label: "By photo", value: "photo" },
  { label: "By person", value: "person" },
];

/** Who voted for which photo. Opens from the results, so only after your own vote. */
export function RallyResultsDetailScreen() {
  const groupId = useGroupId();
  const { rallyId } = useLocalSearchParams<{ rallyId: string }>();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const [view, setView] = useState(VIEWS[0].value);
  const { refreshing, refresh } = useRefresh(groupId);

  const submissions = useRallySubmissions(groupId, rallyId);
  const group = useGroup(groupId);
  const isPending = submissions.isPending || group.isPending;
  const isLoadingError = submissions.isLoadingError || group.isLoadingError;

  const members = group.data?.members ?? [];
  const photos = votesByPhoto(
    (submissions.data ?? []).map((submission) => ({
      ...submission,
      label: personOf(submission, members, userId).label,
    })),
    members,
    userId
  );

  return (
    <View className="flex-1 bg-background">
      {!isPending && !isLoadingError ? (
        <View className="px-5 pb-0.5 pt-2.5">
          <Segmented stretch options={VIEWS} value={view} onChange={setView} />
        </View>
      ) : null}

      <Screen key={view} onRefresh={refresh} refreshing={refreshing}>
        {isPending ? (
          <DetailSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the details"
            error={submissions.error ?? group.error}
            onRetry={refresh}
            isRetrying={refreshing}
          />
        ) : view === "photo" ? (
          <>
            {photos
              .filter(({ users }) => users.length > 0)
              .map((photo) => (
                <AnswerCard
                  key={photo.value}
                  bar={photo}
                  voters={votersOf(photo.users, members, userId)}
                  title={photo.label}
                  amount={photo.votes}
                />
              ))}
            <NoVotes answers={photos.filter(({ users }) => users.length === 0)} />
          </>
        ) : (
          <RowGroup>
            {answersByPerson(photos, members, userId).map(({ person, answers: [photo] }) => (
              <PersonRow
                key={person.id}
                person={person}
                right={
                  <Thumbnail uri={photo.imageUrl ?? ""} cacheKey={photo.value} size={56} />
                }
              >
                <Text variant="secondary">
                  {photo.label === "You" ? "Your photo" : `${photo.label}’s photo`}
                </Text>
              </PersonRow>
            ))}
          </RowGroup>
        )}
      </Screen>
    </View>
  );
}
