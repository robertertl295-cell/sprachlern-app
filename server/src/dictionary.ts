import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

const EntrySchema = z.object({
  query: z.string().describe("Das nachgeschlagene Wort, wie eingegeben"),
  french: z.string().describe("Grundform auf Französisch, bei Nomen mit Artikel, z. B. 'la pomme'"),
  german: z.string().describe("Deutsche Übersetzung(en), kurz"),
  wordType: z.string().describe("Wortart auf Deutsch: Nomen, Verb, Adjektiv, …"),
  gender: z.enum(["m", "f", ""]).describe("Bei Nomen: m (männlich) oder f (weiblich); sonst leer"),
  pronunciation: z.string().describe("Einfache Lautschrift für Deutschsprachige, z. B. 'la POMM'"),
  examples: z
    .array(z.object({ french: z.string(), german: z.string() }))
    .describe("2 bis 3 einfache Beispielsätze auf Niveau A1/A2"),
  present: z
    .array(z.object({ pronoun: z.string(), form: z.string() }))
    .describe("Nur bei Verben: Präsens für je, tu, il/elle, nous, vous, ils/elles; sonst leer"),
  pastParticiple: z.string().describe("Nur bei Verben: passé composé für 'je', z. B. 'j'ai mangé'; sonst leer"),
  wordFamily: z
    .array(z.object({ french: z.string(), german: z.string() }))
    .describe("2 bis 4 verwandte Wörter derselben Wortfamilie, z. B. manger → le manger, la mangeoire"),
  note: z.string().describe("Optional ein kurzer Hinweis auf Deutsch (unregelmäßig, falsche Freunde, …); sonst leer"),
});

export type Entry = z.infer<typeof EntrySchema>;

export async function lookUp(client: Anthropic, model: string, word: string): Promise<Entry> {
  const response = await client.messages.parse({
    model,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(EntrySchema) },
    system:
      "Du bist ein Französisch-Deutsch-Wörterbuch für Deutschsprachige auf Anfängerniveau. " +
      "Das Wort kann Deutsch oder Französisch sein; gib immer den französischen Eintrag zurück. " +
      "Ist die Eingabe kein Wort, nimm das naheliegendste Wort.",
    messages: [{ role: "user", content: `Wort: ${word}` }],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("Zu diesem Wort gibt es keinen Eintrag.");
  }
  return response.parsed_output;
}
