import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AvatarMenu } from "@/components/ui/avatar-menu";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PickedImage } from "@/lib/api/upload";
import { useUpdateUser, useUploadAvatar } from "@/lib/api/user";
import { useAuth } from "@/lib/auth/auth-context";
import { getPendingInvite } from "@/lib/auth/session";
import { cleanName, MAX_NAME_LENGTH } from "@/lib/profile";

export function SetupNameScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completeNameSetup, needsNameSetup, user } = useAuth();
  const updateUser = useUpdateUser();
  const uploadAvatar = useUploadAvatar();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<PickedImage | null>(null);

  const name = cleanName(text);
  // Named already: still joining the group from an invite.
  const isSaving = updateUser.isPending || uploadAvatar.isPending || !needsNameSetup;

  // Done here. With an invite, `useFirstStart` goes on to the group instead.
  useEffect(() => {
    if (!needsNameSetup && !getPendingInvite()) router.replace("/");
  }, [needsNameSetup, router]);

  // If something fails, the usual message says so and you stay here.
  const save = async (username: string) => {
    try {
      await updateUser.mutateAsync({ username });
    } catch {
      return;
    }
    try {
      if (photo) await uploadAvatar.mutateAsync(photo);
    } catch {
      // Without the photo, the next tap on the button goes on.
      setPhoto(null);
      return;
    }
    completeNameSetup(username);
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Screen contentContainerClassName="gap-2.5 px-5 pb-2.5 pt-10">
        <Text variant="headline" className="mb-6 px-1">
          What do your friends call you?
        </Text>
        <Field
          autoFocus
          value={text}
          onChangeText={setText}
          placeholder="Your name"
          maxLength={MAX_NAME_LENGTH}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="nickname"
          returnKeyType="done"
          maxFontSizeMultiplier={1.3}
          className="min-h-[76px] rounded-[28px] px-[22px]"
          inputClassName="text-[28px] font-bold"
        />
        <AvatarMenu
          label={photo ? "Change photo" : "Add a photo"}
          disabled={isSaving}
          onPick={setPhoto}
          onRemove={photo ? () => setPhoto(null) : undefined}
        >
          <Card size="small" className="min-h-[84px] flex-row items-center gap-3.5 px-4 py-3">
            <UserAvatar
              id={user?.id ?? null}
              name={text.trim()}
              avatarUrl={photo?.uri}
              size={56}
            />
            <View className="flex-1">
              <Text className="font-semibold">{photo ? "Change photo" : "Add a photo"}</Text>
              {photo ? null : (
                <Text className="text-muted-foreground">You can do this later</Text>
              )}
            </View>
          </Card>
        </AvatarMenu>
      </Screen>

      <BottomBar>
        <Button size="lg" disabled={!name || isSaving} onPress={() => name && void save(name)}>
          <Text>{isSaving ? "Saving" : "Continue"}</Text>
        </Button>
      </BottomBar>
    </View>
  );
}
