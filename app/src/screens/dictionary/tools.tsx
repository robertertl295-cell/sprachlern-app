import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { lookUpWord } from "../../api";
import { addCard } from "../../cards";
import { frenchNumber } from "../../data/numbers";
import { PRONOUNS, VERBS, type Verb, withPronoun } from "../../data/verbs";
import { canSpeak, speakFrench } from "../../speech";
import type { Settings } from "../../storage";
import { colors } from "../../theme";
import type { DictionaryEntry } from "../../types";
import { Button } from "../../ui";

/* ---------- Nachschlagen ---------- */

export function LookUp({ settings, onAskTutor }: { settings: Settings; onAskTutor: (text: string) => void }) {
  const [word, setWord] = useState("");
  const [entry, setEntry] = useState<DictionaryEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function search() {
    if (!word.trim() || loading) return;
    setLoading(true);
    setError(null);
    setSaved(null);
    try {
      setEntry(await lookUpWord(settings, word.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex]}
          value={word}
          onChangeText={setWord}
          placeholder="Wort auf Deutsch oder Französisch"
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={search}
          returnKeyType="search"
        />
        <Button label="Suchen" onPress={search} disabled={!word.trim() || loading} />
      </View>
      {loading && <ActivityIndicator color={colors.blue} />}
      {error && <Text style={styles.error}>{error}</Text>}
      {entry && !loading && (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={[styles.word, entry.gender && { color: GENDER[entry.gender].color }]}>{entry.french}</Text>
              <Text style={styles.muted}>
                {[entry.wordType, entry.pronunciation].filter(Boolean).join(" · ")}
              </Text>
            </View>
            {entry.gender ? (
              <Text style={[styles.genderBadge, { color: GENDER[entry.gender].color, backgroundColor: GENDER[entry.gender].bg }]}>
                {GENDER[entry.gender].label}
              </Text>
            ) : null}
          </View>
          {canSpeak && (
            <View style={styles.row}>
              <SpeakButton text={entry.french} />
              <SpeakButton text={entry.french} slow />
            </View>
          )}
          <Text style={styles.german}>{entry.german}</Text>
          {entry.examples.map((ex, i) => (
            <View key={i} style={styles.example}>
              <Text style={styles.exampleFr}>{ex.french}</Text>
              <Text style={styles.muted}>{ex.german}</Text>
            </View>
          ))}
          {entry.present.length > 0 && (
            <View style={styles.stack}>
              <Text style={styles.label}>Präsens</Text>
              <ConjugationTable forms={entry.present.map((p) => `${p.pronoun} ${p.form}`)} />
              {entry.pastParticiple ? <Text style={styles.muted}>passé composé: {entry.pastParticiple}</Text> : null}
            </View>
          )}
          {entry.wordFamily.length > 0 && (
            <View style={styles.stack}>
              <Text style={styles.label}>Wortfamilie</Text>
              {entry.wordFamily.map((w, i) => (
                <Text key={i} style={styles.familyRow}>
                  <Text style={styles.familyFr}>{w.french}</Text> · {w.german}
                </Text>
              ))}
            </View>
          )}
          {entry.note ? <Text style={styles.note}>{entry.note}</Text> : null}
          <View style={[styles.row, { marginTop: 4 }]}>
            <Button
              label={saved === entry.french ? "In deinen Wortkarten" : "Zu Wortkarten"}
              variant="secondary"
              disabled={saved === entry.french}
              onPress={async () => {
                await addCard(entry.french, entry.german);
                setSaved(entry.french);
              }}
              style={styles.flex}
            />
            <Button
              label="Frag den Tutor"
              variant="secondary"
              onPress={() => onAskTutor(`Kannst du mir „${entry.french}“ genauer erklären, mit ein paar Beispielen aus dem Alltag?`)}
              style={styles.flex}
            />
          </View>
        </View>
      )}
      {!entry && !loading && !error && (
        <Text style={styles.muted}>Der Tutor erklärt dir das Wort mit Aussprache, Beispielen und bei Verben der Konjugation.</Text>
      )}
    </View>
  );
}

/* ---------- Konjugieren üben ---------- */

type Filter = "all" | "irregular" | "regular";

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function randomTask(filter: Filter): { verb: Verb; pronoun: number } {
  const pool = VERBS.filter((v) => filter === "all" || (filter === "irregular" ? v.irregular : !v.irregular));
  return { verb: pool[Math.floor(Math.random() * pool.length)], pronoun: Math.floor(Math.random() * 6) };
}

export function ConjugationTrainer() {
  const [filter, setFilter] = useState<Filter>("irregular");
  const [task, setTask] = useState(() => randomTask("irregular"));
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<"right" | "accent" | "wrong" | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const expected = task.verb.present[task.pronoun];

  function check() {
    if (!answer.trim() || result) return;
    const given = answer.trim().toLowerCase().replace(/^(je|j'|tu|il|elle|nous|vous|ils|elles)\s*/, "");
    const verdict = given === expected ? "right" : stripAccents(given) === stripAccents(expected) ? "accent" : "wrong";
    setResult(verdict);
    setScore((s) => ({ right: s.right + (verdict === "wrong" ? 0 : 1), total: s.total + 1 }));
  }

  function next(nextFilter = filter) {
    setTask(randomTask(nextFilter));
    setAnswer("");
    setResult(null);
  }

  return (
    <View style={styles.stack}>
      <Segmented
        options={[
          { key: "irregular", label: "Unregelmäßig" },
          { key: "regular", label: "Regelmäßig" },
          { key: "all", label: "Alle" },
        ]}
        value={filter}
        onChange={(f) => {
          setFilter(f as Filter);
          next(f as Filter);
        }}
      />
      <View style={styles.card}>
        <Text style={styles.muted}>Präsens · {score.right} von {score.total} richtig</Text>
        <Text style={styles.word}>{task.verb.infinitive}</Text>
        <Text style={styles.muted}>{task.verb.german}</Text>
        <View style={[styles.row, { marginTop: 8 }]}>
          <Text style={styles.pronoun}>{PRONOUNS[task.pronoun]}</Text>
          <TextInput
            style={[styles.input, styles.flex]}
            value={answer}
            onChangeText={(t) => {
              setAnswer(t);
              if (result) setResult(null);
            }}
            placeholder="Form eingeben"
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={() => (result ? next() : check())}
          />
        </View>
        {result && (
          <View style={[styles.feedback, { backgroundColor: result === "wrong" ? colors.redSoft : colors.greenSoft }]}>
            <Text style={styles.feedbackTitle}>
              {result === "right" ? "Richtig!" : result === "accent" ? "Fast! Achte auf den Akzent." : "Noch nicht."}
            </Text>
            <Text style={styles.feedbackText}>{withPronoun(task.pronoun, expected)}</Text>
          </View>
        )}
        <View style={styles.row}>
          <Button label="Überspringen" variant="secondary" onPress={() => next()} style={styles.flex} />
          {result ? (
            <Button label="Weiter" onPress={() => next()} style={styles.flex} />
          ) : (
            <Button label="Prüfen" onPress={check} disabled={!answer.trim()} style={styles.flex} />
          )}
        </View>
      </View>
    </View>
  );
}

/* ---------- Unregelmäßige Verben ---------- */

export function VerbList() {
  const [open, setOpen] = useState<string | null>("être");
  const irregular = VERBS.filter((v) => v.irregular);
  return (
    <View style={styles.stack}>
      <Text style={styles.muted}>Die {irregular.length} wichtigsten unregelmäßigen Verben im Präsens und passé composé.</Text>
      {irregular.map((v) => {
        const isOpen = open === v.infinitive;
        return (
          <View key={v.infinitive} style={styles.card}>
            <Pressable
              role="button"
              aria-expanded={isOpen}
              onPress={() => setOpen(isOpen ? null : v.infinitive)}
              style={styles.rowBetween}
            >
              <Text style={styles.verbName}>{v.infinitive}</Text>
              <Text style={styles.muted}>{v.german}</Text>
            </Pressable>
            {isOpen && (
              <View style={styles.stack}>
                <ConjugationTable forms={v.present.map((f, i) => withPronoun(i, f))} />
                <View style={styles.rowBetween}>
                  <Text style={styles.muted}>passé composé: {v.passeCompose}</Text>
                  {canSpeak && <SpeakButton text={v.present.map((f, i) => withPronoun(i, f)).join(", ")} />}
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/* ---------- Zahlen ---------- */

const RANGES = [20, 100, 1000];
const normalizeWords = (s: string) => s.trim().toLowerCase().replace(/-/g, " ").replace(/\s+/g, " ");

export function NumberTrainer() {
  const [max, setMax] = useState(100);
  const [mode, setMode] = useState<"write" | "listen">("write");
  const [n, setN] = useState(() => Math.floor(Math.random() * 101));
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const word = frenchNumber(n);

  function next(newMax = max) {
    const value = Math.floor(Math.random() * (newMax + 1));
    setN(value);
    setAnswer("");
    setResult(null);
    if (mode === "listen") speakFrench(frenchNumber(value));
  }

  function check() {
    if (!answer.trim()) return;
    setResult(mode === "write" ? normalizeWords(answer) === normalizeWords(word) : Number(answer.trim()) === n);
  }

  return (
    <View style={styles.stack}>
      <Segmented
        options={RANGES.map((r) => ({ key: String(r), label: `0–${r}` }))}
        value={String(max)}
        onChange={(v) => {
          setMax(Number(v));
          next(Number(v));
        }}
      />
      <Segmented
        options={[
          { key: "write", label: "Zahl → Wort" },
          ...(canSpeak ? [{ key: "listen", label: "Hören → Zahl" }] : []),
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m as "write" | "listen");
          setAnswer("");
          setResult(null);
          if (m === "listen") speakFrench(word);
        }}
      />
      <View style={styles.card}>
        {mode === "write" ? (
          <Text style={styles.bigNumber}>{n}</Text>
        ) : (
          <Button label="Noch einmal anhören" variant="secondary" onPress={() => speakFrench(word)} />
        )}
        <TextInput
          style={styles.input}
          value={answer}
          onChangeText={(t) => {
            setAnswer(t);
            setResult(null);
          }}
          placeholder={mode === "write" ? "Auf Französisch schreiben" : "Zahl eingeben"}
          keyboardType={mode === "listen" ? "number-pad" : "default"}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={() => (result === null ? check() : next())}
        />
        {result !== null && (
          <View style={[styles.feedback, { backgroundColor: result ? colors.greenSoft : colors.redSoft }]}>
            <Text style={styles.feedbackTitle}>{result ? "Richtig!" : "Noch nicht."}</Text>
            <Text style={styles.feedbackText}>
              {n} = {word}
            </Text>
          </View>
        )}
        <View style={styles.row}>
          {canSpeak && mode === "write" && (
            <Button label="Anhören" variant="secondary" onPress={() => speakFrench(word)} style={styles.flex} />
          )}
          {result === null ? (
            <Button label="Prüfen" onPress={check} disabled={!answer.trim()} style={styles.flex} />
          ) : (
            <Button label="Weiter" onPress={() => next()} style={styles.flex} />
          )}
        </View>
      </View>
    </View>
  );
}

/* ---------- Bausteine ---------- */

export function ConjugationTable({ forms }: { forms: string[] }) {
  return (
    <View style={styles.table}>
      {forms.map((f, i) => (
        <Text key={i} style={styles.tableCell}>
          {f}
        </Text>
      ))}
    </View>
  );
}

export function SpeakButton({ text, slow }: { text: string; slow?: boolean }) {
  const label = slow ? "Langsam" : "Anhören";
  return (
    <Pressable role="button" accessibilityLabel={label} onPress={() => speakFrench(text, slow ? 0.55 : 0.9)} style={styles.speakButton}>
      <Text style={styles.speak}>{label}</Text>
    </Pressable>
  );
}

export const GENDER = {
  m: { label: "männlich · le", color: colors.blue, bg: colors.blueSoft },
  f: { label: "weiblich · la", color: colors.red, bg: colors.redSoft },
} as const;

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          role="button"
          aria-pressed={value === o.key}
          onPress={() => onChange(o.key)}
          style={[styles.segment, value === o.key && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, value === o.key && styles.segmentTextActive]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 16, maxWidth: 720, width: "100%", alignSelf: "center" },
  stack: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  tabs: { flexDirection: "row", paddingHorizontal: 12, gap: 4, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.bg },
  tab: { paddingVertical: 12, paddingHorizontal: 8, borderBottomWidth: 2, borderBottomColor: "transparent", flexGrow: 1, alignItems: "center" },
  tabActive: { borderBottomColor: colors.blue },
  tabText: { fontSize: 14, color: colors.muted, fontWeight: "600" },
  tabTextActive: { color: colors.blue },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 10, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.bg },
  card: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16, gap: 8 },
  word: { fontSize: 26, fontWeight: "700", color: colors.ink },
  german: { fontSize: 17, color: colors.ink },
  muted: { fontSize: 14, color: colors.muted },
  label: { fontSize: 13, fontWeight: "700", color: colors.grey },
  example: { borderLeftWidth: 0, backgroundColor: colors.soft, borderRadius: 10, padding: 10, gap: 2 },
  exampleFr: { fontSize: 16, color: colors.ink },
  note: { fontSize: 14, color: colors.grey, backgroundColor: colors.amberSoft, borderRadius: 10, padding: 10 },
  error: { color: "#b91c1c" },
  pronoun: { fontSize: 18, fontWeight: "600", color: colors.blue, minWidth: 72 },
  feedback: { borderRadius: 10, padding: 12, gap: 2 },
  feedbackTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  feedbackText: { fontSize: 16, color: colors.ink },
  verbName: { fontSize: 18, fontWeight: "700", color: colors.ink },
  table: { flexDirection: "row", flexWrap: "wrap", rowGap: 6 },
  tableCell: { width: "50%", fontSize: 16, color: colors.ink },
  speak: { fontSize: 14, color: colors.blue, fontWeight: "600" },
  speakButton: { minHeight: 36, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.blueSoft, justifyContent: "center" },
  genderBadge: { fontSize: 12, fontWeight: "700", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
  familyRow: { fontSize: 15, color: colors.muted },
  familyFr: { color: colors.ink, fontWeight: "600" },
  listRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 2 },
  bigNumber: { fontSize: 56, fontWeight: "700", color: colors.ink, textAlign: "center" },
  segmented: { flexDirection: "row", backgroundColor: colors.greySoft, borderRadius: 12, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  segmentActive: { backgroundColor: colors.bg },
  segmentText: { fontSize: 14, color: colors.muted, fontWeight: "600" },
  segmentTextActive: { color: colors.ink },
});
