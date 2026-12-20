import { askDemoTutor, DEMO } from "./demo";
import type { ChatMessage, Settings } from "./storage";

/**
 * Schickt den Chatverlauf an den eigenen Server und ruft onText mit dem bisher
 * empfangenen Text auf, während die Antwort hereinströmt. Gibt die ganze Antwort zurück.
 */
export async function askTutor(
  settings: Settings,
  messages: ChatMessage[],
  onText: (textSoFar: string) => void,
): Promise<string> {
  if (DEMO) return askDemoTutor(messages, onText);
  const response = await fetch(`${settings.apiUrl.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-app-token": settings.appToken },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    let message = `Fehler ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // keine JSON-Antwort
    }
    throw new Error(message);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    onText(text);
    return text;
  }

  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
  text += decoder.decode();
  onText(text);
  return text;
}

/** Holt den LERNSTAND-Block aus einer Antwort des Tutors, falls vorhanden. */
export function extractLernstand(text: string): string | null {
  const fenced = text.match(/```[a-z]*\s*(LERNSTAND[\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const plain = text.match(/(LERNSTAND[\s\S]*)$/);
  return plain ? plain[1].trim() : null;
}
