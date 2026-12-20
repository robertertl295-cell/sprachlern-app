import AsyncStorage from "@react-native-async-storage/async-storage";

/** Eine Wortkarte mit einfacher Wiederholung in wachsenden Abständen (Leitner-System). */
export type Card = { id: string; french: string; german: string; box: number; due: string };

const KEY = "word-cards";
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function loadCards(): Promise<Card[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Card[]) : [];
  } catch {
    return [];
  }
}

async function saveCards(cards: Card[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(cards));
  } catch {
    // Speicher nicht verfügbar: Karten gelten nur für diese Sitzung.
  }
}

export async function addCard(french: string, german: string): Promise<boolean> {
  const cards = await loadCards();
  if (cards.some((c) => c.french === french)) return false;
  cards.push({ id: `${Date.now()}-${cards.length}`, french, german, box: 0, due: today() });
  await saveCards(cards);
  return true;
}

export function dueCards(cards: Card[]): Card[] {
  const now = today();
  return cards.filter((c) => c.due <= now);
}

/** Gewusst: eine Stufe höher, längerer Abstand. Nicht gewusst: zurück an den Anfang, heute noch einmal. */
export async function answerCard(cards: Card[], id: string, known: boolean): Promise<Card[]> {
  const next = cards.map((c) => {
    if (c.id !== id) return c;
    const box = known ? Math.min(c.box + 1, INTERVAL_DAYS.length - 1) : 0;
    return { ...c, box, due: today(known ? INTERVAL_DAYS[box] : 0) };
  });
  await saveCards(next);
  return next;
}
