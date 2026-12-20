import { Platform } from "react-native";

const available = Platform.OS === "web" && typeof window !== "undefined" && "speechSynthesis" in window;

let frenchVoice: SpeechSynthesisVoice | null = null;

/**
 * Sucht die beste französische Stimme. Browser laden ihre Stimmen erst nach und nach
 * (Ereignis „voiceschanged“), deshalb wird bei jeder neuen Liste noch einmal gesucht.
 * Bevorzugt werden Stimmen aus Frankreich, dann hochwertige („Premium“, „Enhanced“, Google).
 */
function pickFrenchVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const french = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith("fr"));
  if (french.length === 0) return null;
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.replace("_", "-").toLowerCase() === "fr-fr" ? 4 : 0) +
    (/premium|enhanced|natural|google/i.test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0);
  return [...french].sort((a, b) => score(b) - score(a))[0];
}

if (available) {
  frenchVoice = pickFrenchVoice();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    frenchVoice = pickFrenchVoice();
  });
}

/** Wartet kurz, bis der Browser seine Stimmen geladen hat (beim ersten Vorlesen nötig). */
function waitForVoices(): Promise<void> {
  if (frenchVoice || window.speechSynthesis.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    window.speechSynthesis.addEventListener?.("voiceschanged", done, { once: true });
    setTimeout(done, 1000);
  });
}

/** Liest französischen Text mit einer französischen Stimme des Geräts vor (nur Web). */
export async function speakFrench(text: string, rate = 0.9): Promise<void> {
  if (!available) return;
  await waitForVoices();
  frenchVoice = frenchVoice ?? pickFrenchVoice();
  const cleaned = text.replace(/\[[^\]]*\]/g, "").replace(/[*_`#>]/g, "");
  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = frenchVoice?.lang ?? "fr-FR";
  utterance.rate = rate;
  if (frenchVoice) utterance.voice = frenchVoice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

/** true, wenn das Gerät eine französische Stimme hat. */
export function hasFrenchVoice(): boolean {
  return available && (frenchVoice ?? pickFrenchVoice()) !== null;
}

export const canSpeak = available;
