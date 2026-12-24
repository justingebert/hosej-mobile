import { Platform, Share } from "react-native";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { buildInviteLink, useGroupInvite } from "@/lib/api/groups";
import { toastError } from "@/lib/toast";

/** Opens the phone's share sheet with the group's invite link. */
export function InviteButton({
  groupId,
  groupName,
  variant,
}: {
  groupId: string;
  groupName: string;
  variant?: "default" | "secondary";
}) {
  const { data, refetch } = useGroupInvite(groupId);

  const share = async () => {
    const code = data?.code ?? (await refetch()).data?.code;
    if (!code) {
      toastError("Couldn’t get the invite link", "Check your connection and try again.");
      return;
    }

    const url = buildInviteLink(code);
    const message = `Join my group "${groupName}" on HoseJ!`;
    try {
      await Share.share(
        Platform.OS === "ios"
          ? { title: message, url, message }
          : { title: message, message: `${message}\n${url}` }
      );
    } catch {
      // Closed without sharing.
    }
  };

  return (
    <Button size="lg" variant={variant} onPress={share}>
      <Text>Invite someone</Text>
    </Button>
  );
}
