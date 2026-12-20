import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Settings } from "../storage";
import { colors } from "../theme";
import { Header } from "../ui";
import { CheatSheet, FalseFriends, Idioms, TimeTrainer, WordCards } from "./dictionary/extras";
import { ConjugationTrainer, LookUp, NumberTrainer, VerbList } from "./dictionary/tools";

type ToolKey = "lookup" | "idioms" | "falseFriends" | "conjugate" | "verbs" | "cards" | "themes" | "numbers" | "time" | "dateMoney" | "grammar" | "record";

type Tool = { key: ToolKey; title: string; description: string; ready: boolean };
type Block = { title: string; color: string; bg: string; tools: Tool[] };

/** Alles im Wörterbuch, nach Themenblöcken geordnet. */
const BLOCKS: Block[] = [
  {
    title: "Nachschlagen",
    color: colors.blue,
    bg: colors.blueSoft,
    tools: [
      { key: "lookup", title: "Wörterbuch", description: "Bedeutung, Aussprache, Beispiele, Wortfamilie", ready: true },
      { key: "idioms", title: "Redewendungen", description: "Was man im Alltag wirklich sagt", ready: true },
      { key: "falseFriends", title: "Falsche Freunde", description: "Klingt deutsch, heißt etwas anderes", ready: true },
    ],
  },
  {
    title: "Verben",
    color: colors.red,
    bg: colors.redSoft,
    tools: [
      { key: "conjugate", title: "Konjugieren üben", description: "Form eintippen, sofort prüfen", ready: true },
      { key: "verbs", title: "Unregelmäßige Verben", description: "Die wichtigsten auf einen Blick", ready: true },
    ],
  },
  {
    title: "Wortschatz",
    color: colors.green,
    bg: colors.greenSoft,
    tools: [
      { key: "cards", title: "Wortkarten", description: "Wiederholen im richtigen Abstand", ready: true },
      { key: "themes", title: "Themenwortschatz", description: "Essen, Reisen, Wohnen, mit Bildern", ready: false },
    ],
  },
  {
    title: "Alltag",
    color: colors.amber,
    bg: colors.amberSoft,
    tools: [
      { key: "numbers", title: "Zahlen", description: "Schreiben und hören bis 1000", ready: true },
      { key: "time", title: "Uhrzeit", description: "Il est quatorze heures …", ready: true },
      { key: "dateMoney", title: "Datum und Geld", description: "Wochentage, Monate, Preise", ready: false },
    ],
  },
  {
    title: "Grammatik und Aussprache",
    color: colors.violet,
    bg: colors.violetSoft,
    tools: [
      { key: "grammar", title: "Grammatik-Spickzettel", description: "Artikel, Geschlecht, Verneinung, Zeiten", ready: true },
      { key: "record", title: "Aussprache aufnehmen", description: "Selbst sprechen und vergleichen", ready: false },
    ],
  },
];

const TOOLS = BLOCKS.flatMap((b) => b.tools);

export function DictionaryScreen({ settings, onAskTutor }: { settings: Settings; onAskTutor: (text: string) => void }) {
  const [open, setOpen] = useState<ToolKey | null>(null);
  const tool = TOOLS.find((t) => t.key === open);

  if (tool) {
    return (
      <View style={styles.flex}>
        <Header title={tool.title} subtitle="Wörterbuch" onBack={() => setOpen(null)} />
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {tool.key === "lookup" && <LookUp settings={settings} onAskTutor={onAskTutor} />}
          {tool.key === "idioms" && <Idioms />}
          {tool.key === "falseFriends" && <FalseFriends />}
          {tool.key === "conjugate" && <ConjugationTrainer />}
          {tool.key === "verbs" && <VerbList />}
          {tool.key === "cards" && <WordCards />}
          {tool.key === "numbers" && <NumberTrainer />}
          {tool.key === "time" && <TimeTrainer />}
          {tool.key === "grammar" && <CheatSheet />}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <Header title="Wörterbuch" subtitle="Nachschlagen und trainieren" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        {BLOCKS.map((block) => (
          <View key={block.title} style={styles.block}>
            <Text style={[styles.blockTitle, { color: block.color }]}>{block.title}</Text>
            <View style={styles.list}>
              {block.tools.map((t, i) => (
                <Pressable
                  key={t.key}
                  role="button"
                  accessibilityLabel={t.ready ? t.title : `${t.title}, bald verfügbar`}
                  disabled={!t.ready}
                  onPress={() => setOpen(t.key)}
                  style={[styles.item, i > 0 && styles.itemBorder]}
                >
                  <View style={[styles.dot, { backgroundColor: block.bg }]}>
                    <View style={[styles.dotInner, { backgroundColor: block.color }]} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.itemTitle, !t.ready && styles.dim]}>{t.title}</Text>
                    <Text style={styles.itemText}>{t.description}</Text>
                  </View>
                  {t.ready ? <Text style={styles.chevron}>›</Text> : <Text style={styles.soon}>Bald</Text>}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 20, maxWidth: 720, width: "100%", alignSelf: "center" },
  block: { gap: 8 },
  blockTitle: { fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6 },
  list: { backgroundColor: colors.bg, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 60 },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  dot: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  dotInner: { width: 10, height: 10, borderRadius: 5 },
  itemTitle: { fontSize: 16, fontWeight: "600", color: colors.ink },
  dim: { color: colors.muted },
  itemText: { fontSize: 13, color: colors.muted, marginTop: 1 },
  chevron: { fontSize: 24, color: "#9ca3af" },
  soon: { fontSize: 12, fontWeight: "600", color: colors.muted, backgroundColor: colors.greySoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
});
