import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { type Card, answerCard, dueCards, loadCards } from "../../cards";
import { frenchTime } from "../../data/numbers";
import { CHEAT_SHEET, FALSE_FRIENDS, IDIOMS } from "../../data/reference";
import { canSpeak, speakFrench } from "../../speech";
import { colors } from "../../theme";
import { Button } from "../../ui";
import { Segmented, SpeakButton, styles } from "./tools";

/* ---------- Wortkarten mit Wiederholung ---------- */

export function WordCards() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState<"fr" | "de">("fr");

  useEffect(() => {
    loadCards().then(setCards);
  }, []);

  if (!cards) return null;
  const due = dueCards(cards);
  const current = due[0];

  async function answer(known: boolean) {
    if (!cards || !current) return;
    setCards(await answerCard(cards, current.id, known));
    setFlipped(false);
  }

  if (cards.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.german}>Noch keine Wortkarten.</Text>
        <Text style={styles.muted}>
          Schlag ein Wort nach und tippe auf „Zu Wortkarten“. Die Karten kommen dann in wachsenden Abständen wieder: am selben Tag, nach
          einem Tag, nach drei Tagen, nach einer Woche und so weiter.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <Segmented
        options={[
          { key: "fr", label: "Französisch zuerst" },
          { key: "de", label: "Deutsch zuerst" },
        ]}
        value={direction}
        onChange={(d) => {
          setDirection(d as "fr" | "de");
          setFlipped(false);
        }}
      />
      <Text style={styles.muted}>
        {due.length === 0 ? "Für heute alles wiederholt." : `Heute fällig: ${due.length}`} · {cards.length} Karten insgesamt
      </Text>
      {current ? (
        <View style={styles.card}>
          <Text style={styles.label}>Stufe {current.box + 1} von 6</Text>
          <Text style={styles.word}>{direction === "fr" ? current.french : current.german}</Text>
          {flipped ? (
            <>
              <Text style={styles.german}>{direction === "fr" ? current.german : current.french}</Text>
              {canSpeak && <SpeakButton text={current.french} />}
              <View style={styles.row}>
                <Button label="Nicht gewusst" variant="secondary" onPress={() => answer(false)} style={styles.flex} />
                <Button label="Gewusst" onPress={() => answer(true)} style={styles.flex} />
              </View>
            </>
          ) : (
            <Button label="Umdrehen" onPress={() => setFlipped(true)} />
          )}
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.greenSoft, borderColor: colors.greenSoft }]}>
          <Text style={styles.german}>Super, morgen geht es weiter.</Text>
        </View>
      )}
    </View>
  );
}

/* ---------- Uhrzeit ---------- */

const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[-.!?]/g, " ")
    .replace(/^il est\s+/, "")
    .replace(/\s+/g, " ")
    .trim();

function randomTime() {
  return { hour: Math.floor(Math.random() * 24), minute: Math.floor(Math.random() * 12) * 5 };
}

export function TimeTrainer() {
  const [time, setTime] = useState(randomTime);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const spoken = frenchTime(time.hour, time.minute);
  const shown = `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`;

  function check() {
    if (!answer.trim()) return;
    setResult(normalize(answer) === normalize(spoken));
  }

  function next() {
    setTime(randomTime());
    setAnswer("");
    setResult(null);
  }

  return (
    <View style={styles.stack}>
      <Text style={styles.muted}>
        Schreib die Uhrzeit aus, wie man sie offiziell sagt (24 Stunden), zum Beispiel „Il est quatorze heures trente.“
      </Text>
      <View style={styles.card}>
        <Text style={styles.bigNumber}>{shown}</Text>
        <TextInput
          style={styles.input}
          value={answer}
          onChangeText={(t) => {
            setAnswer(t);
            setResult(null);
          }}
          placeholder="Il est …"
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={() => (result === null ? check() : next())}
        />
        {result !== null && (
          <View style={[styles.feedback, { backgroundColor: result ? colors.greenSoft : colors.redSoft }]}>
            <Text style={styles.feedbackTitle}>{result ? "Richtig!" : "Noch nicht."}</Text>
            <Text style={styles.feedbackText}>{spoken}</Text>
          </View>
        )}
        <View style={styles.row}>
          {canSpeak && <Button label="Anhören" variant="secondary" onPress={() => speakFrench(spoken)} style={styles.flex} />}
          {result === null ? (
            <Button label="Prüfen" onPress={check} disabled={!answer.trim()} style={styles.flex} />
          ) : (
            <Button label="Weiter" onPress={next} style={styles.flex} />
          )}
        </View>
      </View>
    </View>
  );
}

/* ---------- Nachschlagelisten ---------- */

export function CheatSheet() {
  return (
    <View style={styles.stack}>
      {CHEAT_SHEET.map((section) => (
        <View key={section.title} style={styles.card}>
          <Text style={styles.verbName}>{section.title}</Text>
          {section.rows.map((row, i) => (
            <Text key={i} style={styles.familyRow}>
              • {row}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function FalseFriends() {
  return (
    <View style={styles.card}>
      <Text style={styles.muted}>Wörter, die deutsch klingen, aber etwas anderes bedeuten.</Text>
      {FALSE_FRIENDS.map((f) => (
        <View key={f.french} style={styles.listRow}>
          <Text style={styles.verbName}>{f.french}</Text>
          <Text style={styles.german}>= {f.means}</Text>
          <Text style={styles.muted}>
            nicht „{f.notGerman}“, das heißt {f.instead}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function Idioms() {
  return (
    <View style={styles.card}>
      {IDIOMS.map((idiom) => (
        <View key={idiom.french} style={styles.listRow}>
          <View style={styles.rowBetween}>
            <Text style={[styles.verbName, styles.flex]}>{idiom.french}</Text>
            {canSpeak && <SpeakButton text={idiom.french} />}
          </View>
          <Text style={styles.german}>{idiom.german}</Text>
          {idiom.literal ? <Text style={styles.muted}>wörtlich: {idiom.literal}</Text> : null}
        </View>
      ))}
    </View>
  );
}
