// Tests: node --test src/lib/notification-text.test.ts
import type { NotificationLanguage, NotificationStyle } from "./api/types/user";

type Copy = { title: string; body: string };

// Word for word what the server sends (`src/lib/notifications/templates.ts` there).
const NEW_QUESTION: Record<NotificationLanguage, Record<NotificationStyle, Copy>> = {
  en: {
    default: {
      title: "{groupName} dropped new questions ✍️",
      body: "Today's votes are waiting. Don't be the last one.",
    },
    chaos: {
      title: "🚨 {groupName} questions are live 🚨",
      body: "Everyone else is already voting. What's your excuse?",
    },
  },
  de: {
    default: { title: "{groupName} hat neue Fragen ✍️", body: "Die Abstimmung läuft..." },
    chaos: {
      title: "🚨 {groupName} Fragen sind live 🚨",
      body: "Alle anderen voten schon. Was ist deine Ausrede??",
    },
  },
};

/** The notification for new questions, as an example of how they sound. */
export function newQuestionText(
  language: NotificationLanguage,
  style: NotificationStyle,
  groupName: string
): Copy {
  const { title, body } = NEW_QUESTION[language][style];
  return { title: title.replace("{groupName}", () => groupName), body };
}
