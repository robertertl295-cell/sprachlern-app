import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { askTutor, extractLernstand } from "./src/api";
import { DEMO } from "./src/demo";
import { canSpeak, speakFrench } from "./src/speech";
import type { ScrollViewInstance } from "react-native";
import { type ChatMessage, type Settings, storage } from "./src/storage";

const END_SESSION_TEXT =
  "Ich möchte die Sitzung für heute beenden. Bitte schreib mir jetzt den Lernstand-Block.";

function startMessage(lernstand: string | null): string {
  return lernstand
    ? `Hier ist mein Lernstand von der letzten Sitzung:\n\n${lernstand}\n\nLass uns weitermachen.`
    : "Bonjour ! Ich bin neu hier. Bitte beginne mit der Einstufung.";
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lernstand, setLernstand] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    (async () => {
      const [s, m, l] = await Promise.all([
        storage.loadSettings(),
        storage.loadMessages(),
        storage.loadLernstand(),
      ]);
      setSettings(s);
      setMessages(m);
      setLernstand(l);
      setShowSettings(!DEMO && !s.appToken);
      setReady(true);
    })();
  }, []);

  const busy = streaming !== null;

  async function send(text: string, history: ChatMessage[] = messages) {
    if (!settings || busy || !text.trim()) return;
    setError(null);
    const next: ChatMessage[] = [...history, { role: "user", content: text.trim() }];
    setMessages(next);
    setDraft("");
    setStreaming("");
    try {
      const answer = await askTutor(settings, next, setStreaming);
      const withAnswer: ChatMessage[] = [...next, { role: "assistant", content: answer }];
      setMessages(withAnswer);
      await storage.saveMessages(withAnswer);
      const found = extractLernstand(answer);
      if (found) {
        setLernstand(found);
        await storage.saveLernstand(found);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      // Die unbeantwortete Nachricht wieder ins Eingabefeld legen, damit nichts verloren geht.
      setMessages(history);
      setDraft(text);
    } finally {
      setStreaming(null);
    }
  }

  async function newSession() {
    setMessages([]);
    await storage.saveMessages([]);
    await send(startMessage(lernstand), []);
  }

  if (!ready || !settings) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (showSettings) {
    return (
      <SettingsScreen
        initial={settings}
        onSave={async (s) => {
          await storage.saveSettings(s);
          setSettings(s);
          setShowSettings(false);
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Französisch-Tutor</Text>
        <View style={styles.headerButtons}>
          <SmallButton label="Neue Sitzung" onPress={newSession} disabled={busy} />
          <SmallButton
            label="Beenden"
            onPress={() => send(END_SESSION_TEXT)}
            disabled={busy || messages.length === 0}
          />
          <SmallButton label="⚙︎" onPress={() => setShowSettings(true)} disabled={busy} />
        </View>
      </View>
      {DEMO && (
        <Text style={styles.demo}>Vorschau: Der Tutor antwortet hier mit vorgefertigten Beispielen.</Text>
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 && !busy && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                {lernstand
                  ? "Bereit für die nächste Sitzung? Dein Lernstand ist gespeichert."
                  : "Willkommen! Starte mit einer kurzen Einstufung."}
              </Text>
              <SmallButton label="Sitzung starten" onPress={newSession} />
            </View>
          )}
          {messages.map((m, i) => (
            <Bubble key={i} message={m} />
          ))}
          {busy && <Bubble message={{ role: "assistant", content: streaming || "…" }} />}
          {error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Antwort auf Französisch … (? für einen Tipp)"
            multiline
            editable={!busy}
            onKeyPress={(e) => {
              // Enter sendet im Browser, Shift+Enter macht eine neue Zeile.
              const ev = e.nativeEvent as unknown as { key: string; shiftKey?: boolean };
              if (Platform.OS === "web" && ev.key === "Enter" && !ev.shiftKey) {
                (e as unknown as { preventDefault: () => void }).preventDefault();
                send(draft);
              }
            }}
          />
          <SmallButton label="Senden" onPress={() => send(draft)} disabled={busy || !draft.trim()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Text style={styles.bubbleText} selectable>
        {message.content}
      </Text>
      {!mine && canSpeak && message.content.length > 1 && (
        <Pressable role="button" onPress={() => speakFrench(message.content)} hitSlop={8}>
          <Text style={styles.speak}>🔊 Vorlesen</Text>
        </Pressable>
      )}
    </View>
  );
}

function SmallButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label === "⚙︎" ? "Einstellungen" : label}
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function SettingsScreen({
  initial,
  onSave,
}: {
  initial: Settings;
  onSave: (s: Settings) => void;
}) {
  const [apiUrl, setApiUrl] = useState(initial.apiUrl);
  const [appToken, setAppToken] = useState(initial.appToken);
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.settings}>
        <Text style={styles.title}>Einstellungen</Text>
        <Text style={styles.label}>Server-Adresse</Text>
        <TextInput
          style={styles.field}
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.label}>App-Schlüssel (APP_TOKEN vom Server)</Text>
        <TextInput
          style={styles.field}
          value={appToken}
          onChangeText={setAppToken}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <SmallButton
          label="Speichern"
          onPress={() => onSave({ apiUrl: apiUrl.trim(), appToken: appToken.trim() })}
          disabled={!apiUrl.trim()}
        />
      </View>
    </SafeAreaView>
  );
}

const blue = "#1d4ed8";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  screen: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    backgroundColor: "#fff",
  },
  headerButtons: { flexDirection: "row", gap: 6 },
  title: { fontSize: 18, fontWeight: "600", color: "#0f172a" },
  chat: { padding: 16, gap: 10, maxWidth: 720, width: "100%", alignSelf: "center" },
  empty: { alignItems: "center", gap: 12, marginTop: 48 },
  emptyText: { fontSize: 16, color: "#475569", textAlign: "center" },
  bubble: { borderRadius: 14, padding: 12, maxWidth: "88%" },
  mine: { alignSelf: "flex-end", backgroundColor: "#dbeafe" },
  theirs: { alignSelf: "flex-start", backgroundColor: "#fff", borderWidth: 1, borderColor: "#e2e8f0" },
  bubbleText: { fontSize: 16, lineHeight: 23, color: "#0f172a" },
  speak: { marginTop: 8, fontSize: 13, color: blue },
  demo: {
    backgroundColor: "#fef3c7",
    color: "#78350f",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  error: { color: "#b91c1c", textAlign: "center" },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  button: { backgroundColor: blue, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontWeight: "600" },
  settings: { padding: 24, gap: 10, maxWidth: 480, width: "100%", alignSelf: "center" },
  label: { marginTop: 8, color: "#334155" },
  field: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    backgroundColor: "#fff",
  },
});
