import type { ChatMessage } from "./storage";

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
