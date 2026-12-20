import type { ChatMessage } from "./storage";
import type { Cloze, DictionaryEntry } from "./types";

/** Demo-Modus: vorgefertigte Antworten, damit man die App ohne Server ansehen kann. */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === "1";

const SCRIPT = [
  "Bonjour Robert ! Ich bin dein Französisch-Tutor. 😊\n\nZuerst eine kurze Einstufung. Hattest du schon einmal Französisch, zum Beispiel in der Schule? Und warum möchtest du es lernen?",
  "Super, danke! Dann probieren wir ein paar Sätze.\n\nComment tu t'appelles ? Et tu habites où ?\n\n(Wie heißt du? Und wo wohnst du?)",
  "**Besser:** Je m'appelle Robert et j'habite en Allemagne.\n**Warum:** „Habiter“ wird mit „en“ + Land verbunden (en Allemagne, en France).\n\nTrès bien ! Ich schätze dich auf **A0 bis A1** ein. Wir starten im **Einstiegsblock, Woche 1, Tag 1**.\n\nNeue Wörter heute:\n• bonjour (bon-SCHUR) – guten Tag\n• je suis – ich bin\n• enchanté (ã-schã-TE) – freut mich\n\nÜbung 1: Wie sagst du „Ich bin Robert“?",
  "✅ Parfait !\n\nJetzt die Gesprächsszene: Wir sind auf einer Party in Paris. Ich spiele Camille.\n\n**Camille:** Salut ! Je suis Camille. Et toi ?",
  "**Camille:** Enchantée, Robert ! Tu es d'où ?\n[Tipp: „Je suis allemand“ = Ich bin Deutscher]",
];

const LERNSTAND =
  "Bravo, das war eine gute erste Sitzung! Hier dein Lernstand:\n\n```\nLERNSTAND\nNiveau: A0–A1  ·  Block: Einstieg  ·  Woche/Tag: 1/1\nNeue Wörter heute: bonjour, je suis, enchanté, je m'appelle, habiter\nWiederholen (fällig morgen): enchanté, en Allemagne\nHäufige Fehler: Präposition vor Ländern\nNächstes Thema: Zahlen 1–20, Fragen mit „est-ce que“\n```";

export async function askDemoTutor(
  messages: ChatMessage[],
  onText: (textSoFar: string) => void,
): Promise<string> {
  const last = messages[messages.length - 1]?.content ?? "";
  const turn = messages.filter((m) => m.role === "assistant").length;
  const answer = /Lernstand-Block/.test(last) ? LERNSTAND : SCRIPT[Math.min(turn, SCRIPT.length - 1)];
  let text = "";
  for (const word of answer.split(/(?<=\s)/)) {
    text += word;
    onText(text);
    await new Promise((r) => setTimeout(r, 25));
  }
  return answer;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function demoCloze(): Promise<Cloze> {
  await wait(600);
  return {
    title: "Bestellung im Café",
    situation: "Du bestellst in einem Pariser Café Frühstück.",
    lines: [
      { speaker: "Serveur", text: "Bonjour ! Vous désirez ?" },
      { speaker: "Toi", text: "Je voudrais ___ café, s'il vous plaît." },
      { speaker: "Toi", text: "Et ___ croissant aussi." },
      { speaker: "Serveur", text: "Vous voulez ___ eau ?" },
      { speaker: "Toi", text: "Oui, et je prends ___ tarte aux pommes." },
      { speaker: "Toi", text: "L'addition, s'il vous ___ !" },
    ],
    answers: ["un", "un", "de l'", "de la", "plaît"],
    distractors: ["du", "une"],
    tip: "„de la“ steht vor weiblichen, „du“ vor männlichen Wörtern, „de l'“ vor Vokal.",
  };
}

export async function demoEntry(word: string): Promise<DictionaryEntry> {
  await wait(500);
  return {
    query: word,
    french: "manger",
    german: "essen",
    wordType: "Verb",
    gender: "",
    pronunciation: "mã-SCHE",
    examples: [
      { french: "Je mange une pomme.", german: "Ich esse einen Apfel." },
      { french: "Nous mangeons au restaurant.", german: "Wir essen im Restaurant." },
    ],
    present: [
      { pronoun: "je", form: "mange" },
      { pronoun: "tu", form: "manges" },
      { pronoun: "il/elle", form: "mange" },
      { pronoun: "nous", form: "mangeons" },
      { pronoun: "vous", form: "mangez" },
      { pronoun: "ils/elles", form: "mangent" },
    ],
    pastParticiple: "j'ai mangé",
    wordFamily: [
      { french: "immangeable", german: "ungenießbar" },
      { french: "la mangeoire", german: "die Futterkrippe" },
    ],
    note: "Vorschau: Hier steht immer dieser Beispiel-Eintrag. „nous mangeons“ behält das e, damit das g weich bleibt.",
  };
}
