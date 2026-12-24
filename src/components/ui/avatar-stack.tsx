import { View } from "react-native";
import { SantaHat } from "@/components/groups/christmas";
import { Text } from "@/components/ui/text";
import { UserAvatar, type Person } from "@/components/ui/user-avatar";

const MAX_FACES = 7;
const RING = 2.5;
const OVERLAP = 9;

/** Overlapping faces, at most seven and then "+12". Reads out as names. */
export function AvatarStack({
  people,
  size = 40,
  label,
  hats = false,
}: {
  people: Person[];
  size?: number;
  /** What these people have in common, read out before the names: "Answered". */
  label?: string;
  /** Christmas. */
  hats?: boolean;
}) {
  const names = people.map((person) => person.name).join(", ");
  const hidden = people.length - MAX_FACES;

  return (
    <View
      accessible
      role="img"
      accessibilityLabel={label ? `${label}: ${names}` : names}
      className="flex-row items-center"
      // The ring lies around the faces, so the first one still lines up with text.
      style={{ marginLeft: -RING }}
    >
      {people.slice(0, MAX_FACES).map((person, index) => (
        <View
          key={person.id ?? index}
          className="rounded-full border-surface bg-surface"
          style={{ borderWidth: RING, marginLeft: index > 0 ? -OVERLAP - RING * 2 : 0 }}
        >
          <UserAvatar {...person} size={size} />
          {hats ? <SantaHat size={size} /> : null}
        </View>
      ))}
      {hidden > 0 ? <Text className="ml-1.5 text-muted-foreground">+{hidden}</Text> : null}
    </View>
  );
}
