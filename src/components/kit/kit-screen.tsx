import { ImagePlus, Plus, Trash2 } from "lucide-react-native";
import { useRef, useState, type ReactNode } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-group";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Menu } from "@/components/ui/menu";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";

const LANGUAGES = [
  { label: "DE", value: "de" },
  { label: "EN", value: "en" },
];
const COUNTS = ["1", "2", "3"].map((n) => ({ label: n, value: n }));

/**
 * Every shared control on one page, for looking at them together on both
 * phones. No link leads here; open `hosejmobile://kit`.
 */
export function KitScreen() {
  const [on, setOn] = useState(true);
  const [language, setLanguage] = useState("de");
  const [count, setCount] = useState("2");
  const [rating, setRating] = useState(65);
  const [picked, setPicked] = useState("nothing yet");
  const [name, setName] = useState("");
  const smallSheet = useRef<SheetHandle>(null);
  const tallSheet = useRef<SheetHandle>(null);

  return (
    <Screen>
      <Section title="Buttons">
        <Button onPress={() => setPicked("Main action")}>
          <Icon as={Plus} className="size-4" />
          <Text>Main action</Text>
        </Button>
        <View className="flex-row gap-3">
          <Button variant="outline" className="flex-1" onPress={() => setPicked("Join")}>
            <Text>Join</Text>
          </Button>
          <Button className="flex-1" onPress={() => setPicked("Create")}>
            <Text>Create</Text>
          </Button>
        </View>
        <View className="flex-row items-center gap-3">
          <Button variant="secondary" size="sm" onPress={() => setPicked("Small")}>
            <Text>Small</Text>
          </Button>
          <Button variant="outline" size="icon" accessibilityLabel="Add">
            <Icon as={Plus} className="size-5" />
          </Button>
          <Button variant="ghost" size="icon" accessibilityLabel="Remove">
            <Icon as={Trash2} className="size-5" />
          </Button>
          <Button variant="link" size="sm" onPress={() => setPicked("Try again")}>
            <Text>Try again</Text>
          </Button>
        </View>
        <Button variant="destructive" onPress={() => setPicked("Leave group")}>
          <Text>Leave group</Text>
        </Button>
        <Button disabled onPress={() => setPicked("should never show")}>
          <Text>Not possible yet</Text>
        </Button>
      </Section>

      <Section title="Choices">
        <Segmented stretch options={COUNTS} value={count} onChange={setCount} />
        <Slider value={rating} min={0} max={100} onValueChange={setRating} />
        <Text variant="muted" className="text-center text-sm">
          {Math.round(rating)}
        </Text>
      </Section>

      <SettingsGroup title="Settings rows">
        <SettingsRow label="Notifications" description="New questions and chat">
          <Switch value={on} onValueChange={setOn} />
        </SettingsRow>
        <SettingsRow label="Switched off by admin">
          <Switch value={false} onValueChange={setOn} disabled />
        </SettingsRow>
        <SettingsRow label="Language">
          <Segmented options={LANGUAGES} value={language} onChange={setLanguage} />
        </SettingsRow>
      </SettingsGroup>

      <Section title="Menu and sheets">
        <Menu
          label="Open menu"
          items={[
            { label: "Take Photo", icon: "camera", onPress: () => setPicked("Take Photo") },
            { label: "Choose Photo", icon: "photo", onPress: () => setPicked("Choose Photo") },
            {
              label: "Remove Photo",
              icon: "trash",
              destructive: true,
              onPress: () => setPicked("Remove Photo"),
            },
          ]}
        >
          <Button variant="outline">
            <Icon as={ImagePlus} className="size-4" />
            <Text>Open menu</Text>
          </Button>
        </Menu>
        <View className="flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onPress={() => smallSheet.current?.present()}
          >
            <Text>Small sheet</Text>
          </Button>
          <Button variant="outline" className="flex-1" onPress={() => tallSheet.current?.present()}>
            <Text>Tall sheet</Text>
          </Button>
        </View>
        <Text variant="muted" className="text-center text-sm">
          Last pressed: {picked}
        </Text>
      </Section>

      <Sheet ref={smallSheet} onDismiss={() => setPicked("closed the small sheet")}>
        <Text variant="large">Add a jukebox</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name"
          className="rounded-xl border border-border bg-card p-4 text-foreground"
          placeholderTextColorClassName="accent-muted-foreground"
        />
        <Button onPress={() => smallSheet.current?.dismiss()}>
          <Text>Done</Text>
        </Button>
      </Sheet>

      <Sheet ref={tallSheet} fullHeight>
        <Text variant="large">Long list</Text>
        <ScrollView className="flex-1">
          {Array.from({ length: 30 }, (_, index) => (
            <Text key={index} className="py-3 text-foreground">
              Row {index + 1}
            </Text>
          ))}
        </ScrollView>
        <Button onPress={() => tallSheet.current?.dismiss()}>
          <Text>Done</Text>
        </Button>
      </Sheet>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text variant="large">{title}</Text>
      {children}
    </View>
  );
}
