import { Platform } from "react-native";

/** Liest französischen Text mit der Sprachausgabe des Browsers vor (nur Web). */
export function speakFrench(text: string, rate = 0.9): void {
  if (Platform.OS !== "web" || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const cleaned = text.replace(/\[[^\]]*\]/g, "").replace(/[*_`#>]/g, "");
  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = "fr-FR";
  utterance.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export const canSpeak = Platform.OS === "web";
