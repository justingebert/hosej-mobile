import * as Updates from "expo-updates";
import { Platform } from "react-native";

// Which code this phone runs, so the server can tell when an old version is no
// longer in use. The date is the day the running update was made.
const date = Updates.createdAt?.toISOString().slice(0, 10) ?? "dev";
const update = Updates.updateId ?? "dev";

/** Sent with every request to our server. */
export const HEADERS = {
  "Content-Type": "application/json",
  "x-hosej-client": `platform=${Platform.OS}&date=${date}&update=${update}`,
};
