import { Image } from "expo-image";
import { User } from "lucide-react-native";
import { StyleSheet, Text as RNText } from "react-native";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/lib/auth/auth-context";

// White on each of these reads at 4.5:1 or better.
const COLORS = [
  "#2f5c9e",
  "#c4523a",
  "#3c7a57",
  "#a5670f",
  "#7a4e8c",
  "#2f7c90",
  "#b5476b",
  "#66752f",
  "#8a5a3c",
  "#4b4e6d",
];
const NOBODY = "#6a6a6f";

/** The same person has the same colour everywhere. */
function colorOf(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export type Person = {
  /** null: the account was deleted. */
  id: string | null;
  name: string;
  avatarUrl?: string;
};

/**
 * Someone's face: their photo, or a white initial on their own colour. For the
 * menu to change your own, see `AvatarMenu`.
 */
export function UserAvatar({
  id,
  name,
  avatarUrl,
  size = 40,
  className,
}: Person & { size?: number; className?: string }) {
  const { needsNameSetup, user } = useAuth();
  // Pages call you "You", but your initial stays the same. Not before you have a name.
  const initialOf = id && id === user?.id && !needsNameSetup ? user.username : name;

  return (
    <Avatar alt={name} className={className} style={{ width: size, height: size }}>
      <AvatarFallback style={{ backgroundColor: id ? colorOf(id) : NOBODY }}>
        {id ? (
          <RNText
            allowFontScaling={false}
            className="font-semibold text-white"
            style={{ fontSize: Math.round(size * 0.4) }}
          >
            {(initialOf || "?").slice(0, 1).toUpperCase()}
          </RNText>
        ) : (
          <Icon as={User} className="text-white" size={Math.round(size * 0.55)} />
        )}
      </AvatarFallback>
      {avatarUrl ? (
        <Image
          // The server signs the link anew every time. The part before "?" stays the
          // same for a photo, so the phone finds the one it already has.
          source={{ uri: avatarUrl, cacheKey: avatarUrl.split("?")[0] }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : null}
    </Avatar>
  );
}
