import AsyncStorage from "@react-native-async-storage/async-storage";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Settings = { apiUrl: string; appToken: string };

const KEYS = {
  settings: "settings",
  messages: "session-messages",
  lernstand: "lernstand",
} as const;

async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function save(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Speicher nicht verfügbar (z. B. in einer eingebetteten Vorschau): Daten gelten nur für diese Sitzung.
  }
}

export const storage = {
  loadSettings: () =>
    load<Settings>(KEYS.settings, {
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000",
      appToken: "",
    }),
  saveSettings: (s: Settings) => save(KEYS.settings, s),
  loadMessages: () => load<ChatMessage[]>(KEYS.messages, []),
  saveMessages: (m: ChatMessage[]) => save(KEYS.messages, m),
  loadLernstand: () => load<string | null>(KEYS.lernstand, null),
  saveLernstand: (l: string) => save(KEYS.lernstand, l),
};
