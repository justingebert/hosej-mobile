import { type Href, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { useCreateGroup } from "@/lib/api/groups";
import type { GroupLanguage } from "@/lib/api/types/group";

const LANGUAGES: { label: string; value: GroupLanguage }[] = [
  { label: "Deutsch", value: "de" },
  { label: "English", value: "en" },
];

export function CreateGroupScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<GroupLanguage>("de");
  const createGroup = useCreateGroup();

  const create = () =>
    createGroup.mutate(
      { name: name.trim(), language },
      { onSuccess: ({ _id }) => router.replace(`/groups/${_id}/dashboard` as Href) }
    );

  return (
    <View className="flex-1 bg-background">
      <Screen contentContainerClassName="gap-2.5 px-5 pb-2.5 pt-[22px]">
        <Text variant="headline" className="mb-[22px] px-1">
          What’s your group called?
        </Text>
        <Field
          autoFocus
          value={name}
          onChangeText={setName}
          placeholder="Group name"
          maxLength={100}
          returnKeyType="done"
          maxFontSizeMultiplier={1.3}
          className="min-h-[76px] rounded-[28px] px-[22px]"
          inputClassName="text-[28px] font-bold"
        />
        <Card size="small" className="gap-3 px-4">
          <Text role="heading" className="px-1.5 font-semibold">
            Your first questions come in
          </Text>
          <Segmented stretch options={LANGUAGES} value={language} onChange={setLanguage} />
        </Card>
      </Screen>

      <BottomBar>
        <Button size="lg" disabled={!name.trim() || createGroup.isPending} onPress={create}>
          <Text>Create group</Text>
        </Button>
      </BottomBar>
    </View>
  );
}
