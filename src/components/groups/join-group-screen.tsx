import { type Href, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api/errors";
import { useGroups, useJoinByCode } from "@/lib/api/groups";
import { inviteCode, joinErrorText } from "@/lib/invite";
import { toastInfo } from "@/lib/toast";

export function JoinGroupScreen() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const { data } = useGroups();
  const joinGroup = useJoinByCode({ suppressErrorToast: true });

  const join = () => {
    const code = inviteCode(text);
    if (!code) {
      setProblem("That’s not an invite link. Paste the whole link, or just the code at its end.");
      return;
    }
    setProblem(null);
    joinGroup.mutate(code, {
      onSuccess: ({ group }) => {
        // The server lets members in again without a word.
        if (data?.groups.some(({ _id }) => _id === group._id)) {
          toastInfo("You’re already in this group");
        }
        router.replace(`/groups/${group._id}/dashboard` as Href);
      },
      onError: (error) =>
        setProblem(
          joinErrorText(error instanceof ApiError ? error.status : undefined, error.message)
        ),
    });
  };

  return (
    <View className="flex-1 bg-background">
      <Screen contentContainerClassName="gap-2.5 px-5 pb-2.5 pt-[22px]">
        <Text variant="headline" className="mb-[22px] px-1">
          Join with a link
        </Text>
        <Field
          autoFocus
          value={text}
          onChangeText={(next) => {
            setText(next);
            setProblem(null);
          }}
          placeholder="Link or code"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="join"
          submitBehavior="submit"
          onSubmitEditing={() => {
            if (text.trim() && !joinGroup.isPending) join();
          }}
          className="min-h-[60px] rounded-[28px] px-[22px]"
        />
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="px-1 pt-1 text-destructive">
            {problem}
          </Text>
        ) : (
          <Text className="px-1 pt-1 text-subtle-foreground">
            Paste the invite link you got. Just the code at its end works too.
          </Text>
        )}
      </Screen>

      <BottomBar>
        <Button size="lg" disabled={!text.trim() || joinGroup.isPending} onPress={join}>
          <Text>Join</Text>
        </Button>
      </BottomBar>
    </View>
  );
}
