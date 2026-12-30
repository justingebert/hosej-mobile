// Lets `node --test` load code that uses the "@/" paths and native modules.
// The native modules come from native.ts next to this file.
import { registerHooks } from "node:module";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";

const NATIVE = [
  "expo/fetch",
  "expo-constants",
  "expo-file-system",
  "expo-secure-store",
  "expo-updates",
  "react-native",
];

registerHooks({
  resolve(specifier, context, next) {
    if (NATIVE.includes(specifier)) return next(new URL("./native.ts", import.meta.url).href, context);
    if (specifier.startsWith("@/")) {
      return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    // Our own files leave the ending out.
    if (/^\.\.?\/[^.]*$/.test(specifier) && context.parentURL?.includes("/src/")) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
