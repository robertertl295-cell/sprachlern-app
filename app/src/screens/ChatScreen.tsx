import { useEffect, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { askTutor, extractLernstand } from "../api";
import { canSpeak, speakFrench } from "../speech";
import { type ChatMessage, type Settings, storage } from "../storage";
import { colors } from "../theme";
import { Button, Header } from "../ui";

const END_SESSION_TEXT = "Ich möchte die Sitzung für heute beenden. Bitte schreib mir jetzt den Lernstand-Block.";

function startMessage(lernstand: string | null): string {
  return lernstand
    ? `Hier ist mein Lernstand von der letzten Sitzung:\n\n${lernstand}\n\nLass uns weitermachen.`
    : "Bonjour ! Ich bin neu hier. Bitte beginne mit der Einstufung.";
}

export function ChatScreen({
  settings,
  lernstand,
  onLernstand,
  prefill,
}: {
  settings: Settings;
  lernstand: string | null;
  onLernstand: (l: string) => void;
  /** Vorgeschlagene Frage, z. B. aus dem Wörterbuch („Frag den Tutor“). */
  prefill?: { text: string; id: number } | null;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (prefill) setDraft(prefill.text);
  }, [prefill]);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const busy = streaming !== null;

  useEffect(() => {
    storage.loadMessages().then(setMessages);
  }, []);

  async function send(text: string, history: ChatMessage[] = messages) {
    if (busy || !text.trim()) return;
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
      if (found) onLernstand(found);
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

  return (
    <View style={styles.flex}>
      <Header
        title="Tutor"
        subtitle="Gespräch und Rollenspiel"
        right={
          <View style={styles.headerButtons}>
            <Button label="Neu" variant="secondary" onPress={newSession} disabled={busy} style={styles.small} />
            <Button
              label="Beenden"
              onPress={() => send(END_SESSION_TEXT)}
              disabled={busy || messages.length === 0}
              style={styles.small}
            />
          </View>
        }
      />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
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
              <Button label="Sitzung starten" onPress={newSession} />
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
          <Button label="Senden" onPress={() => send(draft)} disabled={busy || !draft.trim()} />
        </View>
      </KeyboardAvoidingView>
    </View>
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
          <Text style={styles.speak}>Vorlesen</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerButtons: { flexDirection: "row", gap: 6 },
  small: { paddingVertical: 9, paddingHorizontal: 12 },
  chat: { padding: 16, gap: 10, maxWidth: 720, width: "100%", alignSelf: "center" },
  empty: { alignItems: "center", gap: 12, marginTop: 48 },
  emptyText: { fontSize: 16, color: colors.muted, textAlign: "center" },
  bubble: { borderRadius: 14, padding: 12, maxWidth: "88%" },
  mine: { alignSelf: "flex-end", backgroundColor: colors.blueSoft },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line },
  bubbleText: { fontSize: 16, lineHeight: 23, color: colors.ink },
  speak: { marginTop: 8, fontSize: 13, color: colors.blue, fontWeight: "600" },
  error: { color: "#b91c1c", textAlign: "center" },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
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
    backgroundColor: colors.bg,
  },
});
