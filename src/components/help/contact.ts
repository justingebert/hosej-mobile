import { Alert, Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { API_URL } from "@/lib/config";

const SUPPORT_EMAIL = "pregame_acid_9o@icloud.com";

const PROBLEM = `What went wrong:


What you did before:
1.
2.

What you expected:
`;

async function writeMail(subject: string, body = "") {
  try {
    await Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    );
  } catch {
    Alert.alert("No mail app found", `Write to us at ${SUPPORT_EMAIL}`);
  }
}

export const reportProblem = () => writeMail("HoseJ: a problem", PROBLEM);
export const askForOldAccount = () => writeMail("HoseJ: lost account");

export const openLegalPage = (path: "/terms" | "/privacy") =>
  WebBrowser.openBrowserAsync(`${API_URL}${path}`);
