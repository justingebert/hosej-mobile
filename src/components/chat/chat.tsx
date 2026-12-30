import { useFocusEffect } from "expo-router";
import { ArrowUp } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";
import { KeyboardEvents } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card, CardColors } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useAddMessage, useChat } from "@/lib/api/chat";
import { useGroup } from "@/lib/api/groups";
import type { ChatMessageDTO } from "@/lib/api/types/chat";
import { useAuth } from "@/lib/auth/auth-context";
import { useReportAction } from "@/lib/moderation";
import { setActiveChat } from "@/lib/push/push";
import { cn } from "@/lib/utils";

// Inline, read-only message list. Feature-agnostic: questions, rallies and the
// jukebox all mount it with their own entity's chat id.
export function ChatMessages({
  groupId,
  chatId,
  onShowLatest,
}: {
  groupId: string;
  chatId: string;
  /** Scroll to the end: your new message is there. Leave it out without a `ChatComposer`. */
  onShowLatest?: () => void;
}) {
  const { user } = useAuth();
  const { data, isPending, isLoadingError, refetch } = useChat(groupId, chatId);
  // Messages only carry a name, the photos come from the group. Without them
  // the faces are initials.
  const { data: group } = useGroup(groupId);

  // Web parity: revalidate when you return to the screen (no polling). Skip the
  // first focus — the query already fetches on mount. While focused, mark this chat
  // active so an incoming push for it is silenced (the handler just refreshes here).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      setActiveChat(chatId);
      if (firstFocus.current) {
        firstFocus.current = false;
      } else {
        refetch();
      }
      return () => setActiveChat(null);
    }, [chatId, refetch])
  );

  const messages = data?.messages ?? [];

  // Nothing below it: the card goes on behind the home indicator. iOS has added
  // that space after the content, so the card reaches into it.
  const { bottom } = useSafeAreaInsets();
  const toTheEdge = onShowLatest
    ? undefined
    : { paddingBottom: bottom + 20, marginBottom: Platform.OS === "ios" ? -bottom : 0 };

  // Once it is laid out, or the page would only scroll to the message before.
  const shown = useRef<number | null>(null);
  const onLayout = () => {
    const isNew = shown.current !== null && messages.length > shown.current;
    shown.current = messages.length;
    if (isNew && user && messages[messages.length - 1].user?._id === user.id) onShowLatest?.();
  };

  return (
    // Down to the message field, or to the end of the page where there is none.
    <Card
      size="section"
      className="-mx-5 mt-2.5 grow gap-2.5 rounded-b-none rounded-t-[32px] px-5 py-5"
      style={toTheEdge}
    >
      <Text variant="heading">Chat</Text>

      {isPending ? (
        <ChatMessagesSkeleton />
      ) : isLoadingError ? (
        <Button variant="link" size="sm" onPress={() => refetch()} className="self-start px-0">
          <Text>Couldn’t load the chat · Try again</Text>
        </Button>
      ) : messages.length === 0 ? (
        <Text className="text-subtle-foreground" onLayout={onLayout}>
          No messages yet
        </Text>
      ) : (
        <View className="gap-2" onLayout={onLayout}>
          {messages.map((message, index) => {
            const author = message.user?._id;
            return (
              <Message
                key={index}
                groupId={groupId}
                chatId={chatId}
                message={message}
                mine={!!user && author === user.id}
                avatarUrl={group?.members.find((member) => member.user === author)?.avatarUrl}
                first={index === 0 || messages[index - 1].user?._id !== author}
              />
            );
          })}
        </View>
      )}
      {/* More of the card below its end: it shows when you drag past the end on iOS. */}
      <View
        pointerEvents="none"
        className="bg-surface"
        style={{ position: "absolute", bottom: -1000, left: 0, right: 0, height: 1000 }}
      />
    </Card>
  );
}

function Message({
  groupId,
  chatId,
  message,
  mine,
  avatarUrl,
  first,
}: {
  groupId: string;
  chatId: string;
  message: ChatMessageDTO;
  mine: boolean;
  avatarUrl?: string;
  /** Of several in a row by the same person: the face and the name are above the first. */
  first: boolean;
}) {
  const reportContent = useReportAction();
  const author = message.user?.deletedAt ? null : message.user;
  const name = author?.username ?? "Deleted user";

  if (mine) {
    return (
      <View
        accessible
        accessibilityLabel={`You: ${message.message}`}
        className="max-w-[88%] self-end rounded-[20px] bg-primary px-3.5 py-[9px]"
        style={{ borderCurve: "continuous" }}
      >
        <Text className="text-primary-foreground">{message.message}</Text>
      </View>
    );
  }

  // Messages have no id of their own, so the chat + timestamp locates one.
  const report = author
    ? () =>
        reportContent("message", {
          targetType: "message",
          targetId: `${chatId}:${message.createdAt}`,
          reportedUser: author._id,
          groupId,
          content: message.message,
        })
    : undefined;

  return (
    <View className={cn("max-w-[88%] items-start gap-1.5 self-start", first && "mt-2")}>
      {first ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="flex-row items-center gap-2"
        >
          <UserAvatar id={author?._id ?? null} name={name} avatarUrl={avatarUrl} size={28} />
          <Text variant="caption" className="shrink font-semibold" numberOfLines={1}>
            {name}
          </Text>
        </View>
      ) : null}
      {/* Long-press is the platform idiom for "act on this message" — a
          visible report button on every bubble would be noise. */}
      <Pressable
        accessibilityLabel={`${name}: ${message.message}`}
        accessibilityActions={report ? [{ name: "longpress", label: "Report" }] : undefined}
        onAccessibilityAction={report}
        onLongPress={report}
        className="rounded-[20px] bg-card px-3.5 py-[9px]"
        style={{ borderCurve: "continuous" }}
      >
        <Text>{message.message}</Text>
      </Pressable>
    </View>
  );
}

function ChatMessagesSkeleton() {
  return (
    <View className="gap-2">
      <Skeleton className="h-10 w-2/5 rounded-[20px]" />
      <Skeleton className="h-10 w-1/2 self-end rounded-[20px]" />
      <Skeleton className="h-10 w-1/3 rounded-[20px]" />
    </View>
  );
}

/** Started messages by account and chat, for when you look at another question or page. */
const unsent = new Map<string, string>();

/**
 * The message field at the bottom of the page, above the keyboard while you
 * type. Goes after `Screen`, once the user has participated (old questions have
 * no composer).
 */
export function ChatComposer({
  groupId,
  chatId,
  onShowLatest,
  above,
}: {
  groupId: string;
  chatId: string;
  /** Scroll to the end: the keyboard has opened. */
  onShowLatest: () => void;
  /** Something small above the field. */
  above?: ReactNode;
}) {
  const { user } = useAuth();
  const draftKey = `${user?.id}:${chatId}`;
  const [text, setText] = useState(unsent.get(draftKey) ?? "");
  useEffect(() => void unsent.set(draftKey, text), [draftKey, text]);
  const addMessage = useAddMessage(
    groupId,
    chatId,
    user ? { _id: user.id, username: user.username } : null
  );
  const trimmed = text.trim();

  const focused = useRef(false);
  useEffect(() => {
    const subscription = KeyboardEvents.addListener("keyboardDidShow", () => {
      if (focused.current) onShowLatest();
    });
    return () => subscription.remove();
  }, [onShowLatest]);

  const send = () => {
    if (!trimmed || addMessage.isPending) return;
    const message = trimmed;
    setText("");
    // Restore the draft if the send fails (the mutation also rolls back its
    // optimistic message + toasts) so the user doesn't have to retype. It goes
    // in front of what they have typed since. Not `mutate` with a callback: that
    // one is dropped if they leave the page meanwhile.
    addMessage.mutateAsync(message).catch(() => {
      const restored = [message, unsent.get(draftKey)].filter(Boolean).join("\n");
      unsent.set(draftKey, restored);
      setText(restored);
    });
  };

  return (
    <BottomBar className="bg-card">
      {above}
      <CardColors>
        <Field
          value={text}
          onChangeText={setText}
          placeholder="Message"
          multiline
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
          }}
          className="rounded-[28px] pr-1"
          inputClassName="max-h-32"
          right={
            trimmed ? (
              <HapticPressable
                haptic="light"
                role="button"
                accessibilityLabel="Send"
                onPress={send}
                disabled={addMessage.isPending}
                className="size-11 items-center justify-center active:opacity-70"
              >
                <View className="size-9 items-center justify-center rounded-full bg-primary">
                  <Icon as={ArrowUp} className="text-primary-foreground" />
                </View>
              </HapticPressable>
            ) : null
          }
        />
      </CardColors>
    </BottomBar>
  );
}
