import { ImagePlus, Plus, Search, Trash2 } from "lucide-react-native";
import { useRef, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { CountBadge } from "@/components/ui/count-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorCard } from "@/components/ui/error-card";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Menu } from "@/components/ui/menu";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ResultBar } from "@/components/ui/result-bar";
import { Row, RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { DatePicker } from "@/components/ui/date-picker";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { toastError, toastSuccess } from "@/lib/toast";

const LANGUAGES = [
  { label: "DE", value: "de" },
  { label: "EN", value: "en" },
];
const COUNTS = ["1", "2", "3"].map((n) => ({ label: n, value: n }));
const PEOPLE = ["Ada", "Bo", "Cy", "Di", "Ed", "Flo", "Gus", "Hal", "Ivy", "Joe"].map((name) => ({
  id: `kit-${name}`,
  name,
}));
const TEXTS = [
  "headline",
  "title",
  "question",
  "heading",
  "body",
  "secondary",
  "caption",
] as const;

/**
 * Every shared part on one page, for looking at them together on both phones.
 * No link leads here; open `hosejmobile://kit`.
 */
export function KitScreen() {
  const [on, setOn] = useState(true);
  const [day, setDay] = useState(() => new Date());
  const [language, setLanguage] = useState("de");
  const [count, setCount] = useState("2");
  const [rating, setRating] = useState(65);
  const [picked, setPicked] = useState("nothing yet");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [kinds, setKinds] = useState(["Text"]);
  const smallSheet = useRef<SheetHandle>(null);
  const tallSheet = useRef<SheetHandle>(null);

  const toggleKind = (kind: string) =>
    setKinds((current) =>
      current.includes(kind) ? current.filter((other) => other !== kind) : [...current, kind]
    );

  return (
    <View className="flex-1 bg-background">
      <Screen contentContainerClassName="gap-8 px-5 pb-5 pt-3.5">
        <Section title="Text">
          {TEXTS.map((variant) => (
            <Text key={variant} variant={variant}>
              {variant}
            </Text>
          ))}
          <Text className="text-destructive">Red text for errors</Text>
        </Section>

        <Section title="Cards">
          <Card tone="active" className="min-h-[300px]" onPress={() => setPicked("the black card")}>
            <CardSample headline="Needs you" action="Answer" />
          </Card>
          <Card className="min-h-[300px]" onPress={() => setPicked("the white card")}>
            <CardSample headline="Up to date" action="Results and chat" />
          </Card>
          <Card size="section" className="gap-3">
            <Text variant="heading">One part of a page</Text>
            <View className="rounded-[20px] bg-card px-4 py-3">
              <Text>bg-card is grey in here</Text>
            </View>
          </Card>
          <View className="flex-row gap-2.5">
            <Card size="small" className="h-[150px] flex-1" onPress={() => setPicked("Rally")}>
              <Text variant="heading">Small</Text>
              <Text className="mt-auto font-semibold">Something to do</Text>
            </Card>
            <Card size="small" className="h-[150px] flex-1">
              <Text variant="heading">Small</Text>
              <Text className="mt-auto text-muted-foreground">Nothing running</Text>
            </Card>
          </View>
        </Section>

        <Section title="People">
          <View className="flex-row flex-wrap items-center gap-2">
            {PEOPLE.map((person) => (
              <UserAvatar key={person.id} {...person} />
            ))}
            <UserAvatar id={null} name="Deleted user" size={30} />
          </View>
          <AvatarStack people={PEOPLE.slice(0, 1)} />
          <AvatarStack people={PEOPLE} />
        </Section>

        <Section title="Rings">
          <View className="flex-row items-center gap-4">
            {[0, 20, 45, 80, 100].map((value) => (
              <ProgressRing key={value} value={value} label={`${value} percent`} />
            ))}
          </View>
        </Section>

        <Section title="Something is new">
          <View className="flex-row gap-4">
            {[1, 12, 120].map((count) => (
              <View key={count} className="flex-1">
                <Card size="small" className="min-h-[84px]" />
                <CountBadge count={count} />
              </View>
            ))}
          </View>
        </Section>

        <Section title="Results">
          <ResultBar label="Yes" percent={62} leading animate />
          <ResultBar label="No" percent={38} />
          <ResultBar label="Falls asleep first" percent={55} leading />
          <ResultBar
            label="You’re incredibly good at a job. But not the one you want."
            percent={30}
            onPress={() => setPicked("an answer")}
          />
          <ResultBar label="Tuesday" percent={0} />
          <ResultBar
            left={<UserAvatar {...PEOPLE[1]} />}
            label="Bo"
            detail="Second line for pairings"
            percent={100}
            leading
          />
        </Section>

        <Section title="Buttons">
          <Button size="lg" onPress={() => setPicked("Main action")}>
            <Text>Main action</Text>
          </Button>
          <Button size="lg" variant="secondary" onPress={() => setPicked("Second action")}>
            <Text>Second action</Text>
          </Button>
          <View className="flex-row gap-2.5">
            <Button variant="outline" className="flex-1" onPress={() => setPicked("Join")}>
              <Text>Outline</Text>
            </Button>
            <Button className="flex-1" onPress={() => setPicked("Create")}>
              <Icon as={Plus} />
              <Text>Normal</Text>
            </Button>
          </View>
          <View className="flex-row items-center gap-3">
            <Button variant="secondary" size="sm" onPress={() => setPicked("Small")}>
              <Text>Small</Text>
            </Button>
            <Button variant="outline" size="icon" accessibilityLabel="Add">
              <Icon as={Plus} />
            </Button>
            <Button variant="ghost" size="icon" accessibilityLabel="Remove">
              <Icon as={Trash2} />
            </Button>
            <Button variant="link" size="sm" onPress={() => setPicked("Try again")}>
              <Text>Try again</Text>
            </Button>
          </View>
          <Button size="lg" variant="destructive" onPress={() => setPicked("Leave group")}>
            <Text>Leave group</Text>
          </Button>
          <Button size="lg" disabled onPress={() => setPicked("should never show")}>
            <Text>Not possible yet</Text>
          </Button>
        </Section>

        <Section title="Choices">
          <View className="flex-row flex-wrap gap-2">
            {["Text", "Photo"].map((kind) => (
              <Chip
                key={kind}
                label={kind}
                selected={kinds.includes(kind)}
                onPress={() => toggleKind(kind)}
              />
            ))}
            <Chip
              label="Ada"
              left={<UserAvatar {...PEOPLE[0]} size={34} />}
              onPress={() => setPicked("Ada")}
            />
            <Chip label="Rating" removable onPress={() => setPicked("removed Rating")} />
          </View>
          <Segmented stretch options={COUNTS} value={count} onChange={setCount} />
          <Slider label="Rating" value={rating} min={0} max={100} onValueChange={setRating} />
          <Text variant="secondary" className="text-center">
            {Math.round(rating)}
          </Text>
        </Section>

        <RowGroup title="Rows">
          <Row label="People" value="10" arrow onPress={() => setPicked("People")} />
          <Row label="Notifications" description="New questions and chat">
            <Switch label="On and off" value={on} onValueChange={setOn} />
          </Row>
          <Row label="Switched off by admin">
            <Switch label="Switched off by admin" value={false} onValueChange={setOn} disabled />
          </Row>
          <Row label="Day">
            <DatePicker value={day} onChange={setDay} />
          </Row>
          <Row label="Language">
            <Segmented options={LANGUAGES} value={language} onChange={setLanguage} />
          </Row>
          <Row label="Leave group" destructive onPress={() => setPicked("Leave group")} />
        </RowGroup>

        <Section title="Fields">
          <Field value={name} onChangeText={setName} placeholder="One line" />
          <Field
            value={name}
            onChangeText={setName}
            placeholder="Search"
            left={<Icon as={Search} className="text-muted-foreground" />}
          />
          <Field
            value={name}
            onChangeText={setName}
            placeholder="Many lines"
            multiline
            inputClassName="min-h-28"
          />
        </Section>

        <Section title="Menu, sheets and messages">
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
              <Icon as={ImagePlus} />
              <Text>Open menu</Text>
            </Button>
          </Menu>
          <View className="flex-row gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => smallSheet.current?.present()}
            >
              <Text>Small sheet</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => tallSheet.current?.present()}
            >
              <Text>Tall sheet</Text>
            </Button>
          </View>
          <View className="flex-row gap-2.5">
            <Button variant="outline" className="flex-1" onPress={() => toastSuccess("Saved")}>
              <Text>Message</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => toastError("Could not save", "Check your connection and try again.")}
            >
              <Text>Error</Text>
            </Button>
          </View>
          <Text variant="secondary" className="text-center">
            Last pressed: {picked}
          </Text>
        </Section>

        <Section title="Loading, error, empty">
          <View className="gap-3">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-48" />
          </View>
          <ErrorCard title="Couldn’t load this" onRetry={() => setPicked("Try again")} />
          <EmptyState title="Nothing here yet" description="It shows up here once it exists." />
        </Section>
      </Screen>

      <BottomBar line>
        <Field
          value={message}
          onChangeText={setMessage}
          placeholder="Stays above the keyboard"
          className="min-h-11"
        />
      </BottomBar>

      <Sheet ref={smallSheet} onDismiss={() => setPicked("closed the small sheet")}>
        <Text variant="heading">Small sheet</Text>
        <Field value={name} onChangeText={setName} placeholder="Name" />
        <AvatarStack people={PEOPLE.slice(0, 3)} />
        <Button size="lg" onPress={() => smallSheet.current?.dismiss()}>
          <Text>Done</Text>
        </Button>
      </Sheet>

      <Sheet ref={tallSheet} fullHeight>
        <Text variant="heading">Long list</Text>
        <ScrollView className="flex-1">
          {Array.from({ length: 30 }, (_, index) => (
            <Text key={index} className="py-3">
              Row {index + 1}
            </Text>
          ))}
        </ScrollView>
        <Button size="lg" onPress={() => tallSheet.current?.dismiss()}>
          <Text>Done</Text>
        </Button>
      </Sheet>
    </View>
  );
}

/** Shows that everything inside a card takes on the card's colours. */
function CardSample({ headline, action }: { headline: string; action: string }) {
  return (
    <>
      <View className="flex-row justify-between px-1">
        <Text variant="headline" className="flex-1">
          {headline}
        </Text>
        <ProgressRing value={70} label="7 of 10" />
      </View>
      <View className="mt-auto gap-2.5 px-1 pb-[18px]">
        <AvatarStack people={PEOPLE} />
        <Text className="text-muted-foreground">Waiting for three others</Text>
      </View>
      <Button size="lg">
        <Text>{action}</Text>
      </Button>
      <Button size="lg" variant="secondary" className="mt-2">
        <Text>Second</Text>
      </Button>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2.5">
      <Text role="heading" className="font-semibold">
        {title}
      </Text>
      {children}
    </View>
  );
}
