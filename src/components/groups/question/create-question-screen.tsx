import { useState } from "react";
import { Keyboard, useWindowDimensions, View } from "react-native";
import { AnswerFields } from "@/components/groups/question/answer-fields";
import { PairingConfig } from "@/components/groups/question/pairing-config";
import { QuestionImagePicker } from "@/components/groups/question/question-image-picker";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Row, RowGroup } from "@/components/ui/row";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useGroup } from "@/lib/api/groups";
import { useCreateQuestion } from "@/lib/api/questions";
import type { PickedImage } from "@/lib/api/upload";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import {
  canOthersAdd,
  EMPTY_DRAFT,
  isReady,
  questionInput,
  type QuestionDraft,
  type QuestionKind,
} from "@/lib/question-draft";
import { KIND_NAMES } from "@/lib/question-kinds";
import { toastSuccess } from "@/lib/toast";

const KINDS: QuestionKind[] = ["custom", "users", "pairing", "rating", "text"];

/** The question side of the Create page, which does the scrolling. */
export function CreateQuestionScreen() {
  const groupId = useGroupId();
  const { fontScale } = useWindowDimensions();
  const { user } = useAuth();
  const { data: group, isLoadingError, refetch } = useGroup(groupId);
  const createQuestion = useCreateQuestion(groupId);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [picture, setPicture] = useState<PickedImage | null>(null);

  const members = group?.members;
  const memberNames = members?.map(({ name }) => name);
  const change = (changes: Partial<QuestionDraft>) => setDraft((now) => ({ ...now, ...changes }));

  const create = () => {
    if (!user) return;
    Keyboard.dismiss();
    createQuestion.mutate(
      {
        ...questionInput(draft, memberNames),
        category: "Daily",
        submittedBy: user.id,
        imageAsset: picture,
      },
      {
        onSuccess: () => {
          // Unless they are already writing the next one.
          setDraft((now) => (now === draft ? EMPTY_DRAFT : now));
          setPicture((now) => (now === picture ? null : now));
          toastSuccess("Your question is in the pool");
        },
      }
    );
  };

  return (
    <>
      <Card className="gap-1 pb-3.5 pt-[7px]">
        <Field
          multiline
          value={draft.question}
          onChangeText={(question) => change({ question })}
          placeholder="Ask your group something"
          maxFontSizeMultiplier={1.3}
          // Two lines, or the end of the placeholder is cut off with large text.
          style={{ minHeight: 26 + 66 * Math.min(fontScale, 1.3) }}
          className="bg-transparent px-0"
          inputClassName="px-0 text-[28px] font-bold leading-[33px]"
        />
        <QuestionImagePicker image={picture} onChange={setPicture} />
      </Card>

      {/* One line across the page, also on a small iPhone. Large text needs a second one. */}
      <View className="flex-row flex-wrap gap-[5px]">
        {KINDS.map((kind) => (
          <Chip
            key={kind}
            size="small"
            label={KIND_NAMES[kind]}
            selected={draft.kind === kind}
            onPress={() => change({ kind })}
          />
        ))}
      </View>

      {draft.kind === "custom" ? (
        <AnswerFields
          name="Answer"
          add="Add an answer"
          items={draft.answers}
          onChange={(answers) => change({ answers })}
        />
      ) : draft.kind === "users" ? (
        <Card size="small" className="gap-3 px-5 pb-[18px]">
          {members ? (
            <AvatarStack
              people={members.map(({ user: id, name, avatarUrl }) => ({ id, name, avatarUrl }))}
              size={38}
            />
          ) : null}
          <Text className="font-semibold">Everyone in the group is an answer</Text>
        </Card>
      ) : draft.kind === "pairing" ? (
        <PairingConfig draft={draft} memberNames={memberNames} onChange={change} />
      ) : (
        <Text className="px-1 py-1.5 text-subtle-foreground">
          {draft.kind === "rating"
            ? "Everyone gives a number from 1 to 10."
            : "Everyone writes their own answer."}
        </Text>
      )}

      {draft.kind === "custom" || draft.kind === "users" ? (
        <RowGroup>
          <Row label="More than one answer">
            <Switch
              label="More than one answer"
              value={draft.several}
              onValueChange={(several) => change({ several })}
            />
          </Row>
          {draft.kind === "custom" ? (
            <Row label="Others can add answers">
              <Switch
                label="Others can add answers"
                value={canOthersAdd(draft)}
                onValueChange={(othersCanAdd) => change({ othersCanAdd })}
              />
            </Row>
          ) : null}
        </RowGroup>
      ) : null}

      <View className="mt-auto gap-1">
        {/* A question for everyone needs their names. */}
        {isLoadingError && draft.kind === "pairing" && draft.everyone ? (
          <Button variant="link" size="sm" onPress={() => void refetch()}>
            <Text>Couldn’t load the people in your group · Try again</Text>
          </Button>
        ) : null}
        <Button
          size="lg"
          disabled={!user || !isReady(draft, memberNames) || createQuestion.isPending}
          onPress={create}
        >
          <Text>Create question</Text>
        </Button>
      </View>
    </>
  );
}
