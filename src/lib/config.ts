import Constants from "expo-constants";

const DEV_API_PORT = 3000;

function devApiUrlFromExpoHost(): string {
  const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
  return `http://${host}:${DEV_API_PORT}`;
}

// Release builds and over-the-air updates must never fall back to a dev machine.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__ ? devApiUrlFromExpoHost() : "https://www.hosej.app");
