import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

export const GAP = "___";

const ClozeSchema = z.object({
  title: z.string().describe("Kurzer Titel auf Deutsch, z. B. 'Bestellung im Café'"),
  situation: z.string().describe("Ein Satz auf Deutsch, der die Situation beschreibt"),
  lines: z
    .array(
      z.object({
        speaker: z.string().describe("Wer spricht, auf Französisch, z. B. 'Serveur' oder 'Toi'"),
        text: z.string().describe(`Französischer Satz; jede Lücke ist genau ${GAP}`),
      }),
    )
    .describe("6 bis 10 Zeilen eines zusammenhängenden Dialogs oder Textes"),
  answers: z.array(z.string()).describe("Die richtigen Wörter für alle Lücken, in der Reihenfolge ihres Auftretens"),
  distractors: z.array(z.string()).describe("2 bis 3 plausible falsche Wörter für die Wortauswahl"),
  tip: z.string().describe("Eine kurze Merkregel auf Deutsch zum geübten Grammatikpunkt"),
});

export type Cloze = z.infer<typeof ClozeSchema>;

export type ClozeRequest = { topic?: string; focus?: string; lernstand?: string | null };

function countGaps(cloze: Cloze): number {
  return cloze.lines.reduce((n, line) => n + line.text.split(GAP).length - 1, 0);
}

function buildPrompt(req: ClozeRequest): string {
  return [
    "Erstelle jetzt einen interaktiven Lückentext für mich. Antworte nur mit dem verlangten JSON.",
    `Thema: ${req.topic?.trim() || "passend zu meinem aktuellen Lernstand"}.`,
    req.focus?.trim() ? `Grammatik- oder Wortschatzschwerpunkt: ${req.focus.trim()}.` : "",
    req.lernstand ? `Mein Lernstand:\n${req.lernstand}` : "Ich bin Anfänger (A0 bis A1), solange kein Lernstand vorliegt.",
    `Regeln: 5 bis 8 Lücken, jede Lücke ist genau ${GAP} und ersetzt ein Wort oder eine kurze Wortgruppe.`,
    "Baue Lücken bevorzugt bei meinen häufigen Fehlern und beim Wortschatz der aktuellen Woche ein.",
    "Wortschatz und Satzlänge strikt auf meinem Niveau. Kein Satz ohne Sinnzusammenhang.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function createCloze(
  client: Anthropic,
  model: string,
  system: string,
  req: ClozeRequest,
): Promise<Cloze> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await client.messages.parse({
      model,
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(ClozeSchema) },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: buildPrompt(req) }],
    });
    const cloze = response.parsed_output;
    if (response.stop_reason === "refusal") throw new Error("Der Tutor konnte diese Übung nicht erstellen.");
    if (cloze && countGaps(cloze) === cloze.answers.length && cloze.answers.length > 0) return cloze;
  }
  throw new Error("Die Übung war fehlerhaft. Bitte noch einmal versuchen.");
}
