import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchCloze } from "../api";
import { canSpeak, speakFrench } from "../speech";
import type { Settings } from "../storage";
import { colors } from "../theme";
import type { Cloze } from "../types";
import { Button, Header } from "../ui";

const GAP = "___";

type Part = { kind: "text"; text: string } | { kind: "gap"; index: number };

/** Zerlegt die Zeilen in Text und Lücken und nummeriert die Lücken durch. */
function splitLines(cloze: Cloze): { speaker: string; parts: Part[] }[] {
  let gap = 0;
  return cloze.lines.map((line) => {
    const pieces = line.text.split(GAP);
    const parts: Part[] = [];
    pieces.forEach((piece, i) => {
      if (piece.trim()) parts.push({ kind: "text", text: piece.trim() });
      if (i < pieces.length - 1) parts.push({ kind: "gap", index: gap++ });
    });
    return { speaker: line.speaker, parts };
  });
}

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/’/g, "'");

export function ClozeScreen({
  settings,
  lernstand,
  onBack,
}: {
  settings: Settings;
  lernstand: string | null;
  onBack: () => void;
}) {
  const [cloze, setCloze] = useState<Cloze | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filled, setFilled] = useState<({ chip: number } | null)[]>([]);
  const [checked, setChecked] = useState(false);

  async function load() {
    setCloze(null);
    setError(null);
    setChecked(false);
    try {
      const next = await fetchCloze(settings, { lernstand });
      setCloze(next);
      setFilled(next.answers.map(() => null));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lines = useMemo(() => (cloze ? splitLines(cloze) : []), [cloze]);
  const chips = useMemo(() => (cloze ? shuffle([...cloze.answers, ...cloze.distractors]) : []), [cloze]);
  const used = new Set(filled.filter((f): f is { chip: number } => f !== null).map((f) => f.chip));
  const correct = cloze ? filled.filter((f, i) => f && normalize(chips[f.chip]) === normalize(cloze.answers[i])).length : 0;

  function pick(chip: number) {
    const slot = filled.findIndex((f) => f === null);
    if (slot < 0 || used.has(chip)) return;
    const next = filled.slice();
    next[slot] = { chip };
    setFilled(next);
    setChecked(false);
  }

  function clear(index: number) {
    if (!filled[index]) return;
    const next = filled.slice();
    next[index] = null;
    setFilled(next);
    setChecked(false);
  }

  return (
    <View style={styles.flex}>
      <Header title={cloze?.title ?? "Lückentext"} subtitle="Lückentext · auf dich zugeschnitten" onBack={onBack} />
      {!cloze && !error && (
        <View style={styles.center}>
          <ActivityIndicator color={colors.blue} />
          <Text style={styles.muted}>Der Tutor erstellt deine Übung …</Text>
        </View>
      )}
      {error && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Button label="Noch einmal versuchen" onPress={load} />
        </View>
      )}
      {cloze && (
        <>
          <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
            <Text style={styles.situation}>{cloze.situation}</Text>
            <Text style={styles.muted}>Tippe auf ein Wort, um die nächste Lücke zu füllen. Tippe auf eine Lücke, um sie zu leeren.</Text>

            <View style={styles.lines}>
              {lines.map((line, li) => (
                <View key={li} style={styles.line}>
                  <Text style={[styles.speaker, { color: li % 2 === 0 ? colors.red : colors.blue }]}>{line.speaker}</Text>
                  <View style={styles.lineParts}>
                    {line.parts.map((part, pi) => {
                      if (part.kind === "text") {
                        return (
                          <Text key={pi} style={styles.lineText}>
                            {part.text}
                          </Text>
                        );
                      }
                      const f = filled[part.index];
                      const ok = f ? normalize(chips[f.chip]) === normalize(cloze.answers[part.index]) : false;
                      return (
                        <Pressable
                          key={pi}
                          role="button"
                          accessibilityLabel={f ? `Lücke leeren: ${chips[f.chip]}` : "Leere Lücke"}
                          onPress={() => clear(part.index)}
                          style={[
                            styles.gap,
                            f ? styles.gapFilled : styles.gapEmpty,
                            checked && f ? (ok ? styles.gapRight : styles.gapWrong) : null,
                          ]}
                        >
                          <Text style={styles.gapText}>{f ? chips[f.chip] : " "}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.chips}>
              {chips.map((label, i) => (
                <Pressable
                  key={i}
                  role="button"
                  disabled={used.has(i)}
                  onPress={() => pick(i)}
                  style={[styles.chip, used.has(i) && styles.chipUsed]}
                >
                  <Text style={[styles.chipText, used.has(i) && styles.chipTextUsed]}>{label}</Text>
                </Pressable>
              ))}
            </View>

            {checked && (
              <View style={[styles.result, { backgroundColor: correct === cloze.answers.length ? colors.greenSoft : colors.amberSoft }]}>
                <Text style={styles.resultTitle}>
                  {correct === cloze.answers.length ? "Parfait ! Alles richtig." : `${correct} von ${cloze.answers.length} richtig`}
                </Text>
                <Text style={styles.resultText}>Merke: {cloze.tip}</Text>
                {canSpeak && (
                  <Pressable
                    role="button"
                    onPress={() => speakFrench(cloze.lines.map((l, i) => fillLine(l.text, i, lines, cloze)).join(" "))}
                  >
                    <Text style={styles.speak}>Ganzen Text vorlesen</Text>
                  </Pressable>
                )}
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Button label="Neue Übung" variant="secondary" onPress={load} style={styles.flex} />
            <Button
              label="Prüfen"
              onPress={() => setChecked(true)}
              disabled={filled.some((f) => f === null)}
              style={{ flex: 2 }}
            />
          </View>
        </>
      )}
    </View>
  );
}

/** Setzt die richtigen Antworten in eine Zeile ein, zum Vorlesen. */
function fillLine(text: string, lineIndex: number, lines: { parts: Part[] }[], cloze: Cloze): string {
  const gaps = lines[lineIndex].parts.filter((p): p is { kind: "gap"; index: number } => p.kind === "gap");
  let i = 0;
  return text.replace(/___/g, () => cloze.answers[gaps[i++]?.index ?? 0] ?? "");
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  content: { padding: 20, gap: 16, maxWidth: 720, width: "100%", alignSelf: "center" },
  situation: { fontSize: 16, color: colors.ink, fontWeight: "600" },
  muted: { fontSize: 14, color: colors.muted, textAlign: "center" },
  error: { color: "#b91c1c", textAlign: "center", fontSize: 15 },
  lines: { gap: 12 },
  line: { gap: 4 },
  speaker: { fontSize: 13, fontWeight: "600" },
  lineParts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  lineText: { fontSize: 17, lineHeight: 26, color: colors.ink },
  gap: { minWidth: 72, minHeight: 38, borderRadius: 10, borderWidth: 2, paddingHorizontal: 10, justifyContent: "center", alignItems: "center" },
  gapEmpty: { borderStyle: "dashed", borderColor: "#9ca3af", backgroundColor: colors.bg },
  gapFilled: { borderColor: colors.blue, backgroundColor: colors.blueSoft },
  gapRight: { borderColor: colors.green, backgroundColor: colors.greenSoft },
  gapWrong: { borderColor: colors.red, backgroundColor: colors.redSoft },
  gapText: { fontSize: 16, fontWeight: "600", color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#c7cff5", backgroundColor: colors.blueSoft, justifyContent: "center" },
  chipUsed: { backgroundColor: colors.greySoft, borderColor: colors.line },
  chipText: { fontWeight: "600", fontSize: 16, color: "#1e3aa8" },
  chipTextUsed: { color: "#9ca3af" },
  result: { borderRadius: 14, padding: 16, gap: 6 },
  resultTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
  resultText: { fontSize: 15, color: colors.grey, lineHeight: 21 },
  speak: { marginTop: 4, fontSize: 14, color: colors.blue, fontWeight: "600" },
  footer: { flexDirection: "row", gap: 10, padding: 16, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
});
