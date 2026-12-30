// Stand-ins for the native modules, for setup.ts. All in one file, because each
// test needs only a few names of each.

// expo-constants, expo-updates, react-native
export default { expoConfig: null };
export const createdAt = new Date("2026-12-30T10:00:00Z");
export const updateId = "update-1";
export const Platform = { OS: "ios" };

// expo-secure-store: what is saved on the phone
export const saved = new Map<string, string>();
export const getItemAsync = async (key: string) => saved.get(key) ?? null;
export const setItemAsync = async (key: string, value: string) => void saved.set(key, value);
export const deleteItemAsync = async (key: string) => void saved.delete(key);

// expo-file-system
export class File {
  uri: string;
  constructor(uri: string) {
    this.uri = uri;
  }
}

// expo/fetch
export type Request = { path: string; method: string; headers: Record<string, string>; body: unknown };
export const requests: Request[] = [];
let answer: (request: Request) => Response | Promise<Response>;

/** What the server answers from now on. Forgets the requests so far. */
export function server(next: typeof answer) {
  requests.length = 0;
  answer = next;
}

export async function fetch(url: string, options: RequestInit = {}): Promise<Response> {
  const { body } = options;
  const request = {
    path: url.replace("https://api.test", ""),
    method: options.method ?? "GET",
    headers: options.headers as Record<string, string>,
    body: typeof body === "string" ? JSON.parse(body) : body,
  };
  requests.push(request);
  return answer(request);
}
