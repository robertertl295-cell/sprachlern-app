import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import cors from "cors";
import express from "express";

const here = path.dirname(fileURLToPath(import.meta.url));
const TUTOR_PROMPT = readFileSync(path.join(here, "..", "prompts", "tutor.md"), "utf8");

const PORT = Number(process.env.PORT ?? 3000);
const MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
// Gemeinsames Geheimnis zwischen App und Server, damit niemand sonst den Server (und dein API-Guthaben) nutzt.
const APP_TOKEN = process.env.APP_TOKEN;
// Einfache Kostenbremse: höchstens so viele Anfragen pro Tag.
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT ?? 300);

if (!APP_TOKEN) {
  console.warn("Warnung: APP_TOKEN ist nicht gesetzt. Der Server nimmt Anfragen ohne Schutz an.");
}

const client = new Anthropic();
const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

let usage = { day: new Date().toISOString().slice(0, 10), count: 0 };
function withinDailyLimit(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (usage.day !== today) usage = { day: today, count: 0 };
  usage.count += 1;
  return usage.count <= DAILY_LIMIT;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

function isChatMessages(value: unknown): value is ChatMessage[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length > 0,
    ) &&
    value[0].role === "user" &&
    value[value.length - 1].role === "user"
  );
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, model: MODEL });
});

// Nimmt den bisherigen Chat entgegen und streamt die Antwort des Tutors als reinen Text zurück.
app.post("/api/chat", async (req, res) => {
  if (APP_TOKEN && req.get("x-app-token") !== APP_TOKEN) {
    res.status(401).json({ error: "Falscher oder fehlender App-Schlüssel." });
    return;
  }
  const messages = req.body?.messages;
  if (!isChatMessages(messages)) {
    res.status(400).json({ error: "Ungültiger Chatverlauf." });
    return;
  }
  if (!withinDailyLimit()) {
    res.status(429).json({ error: "Tageslimit erreicht. Morgen geht es weiter." });
    return;
  }

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");

  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: [{ type: "text", text: TUTOR_PROMPT, cache_control: { type: "ephemeral" } }],
      messages,
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        res.write(event.delta.text);
      }
    }

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      res.write("\n\n(Der Tutor konnte darauf nicht antworten. Formuliere es bitte anders.)");
    } else if (final.stop_reason === "max_tokens") {
      res.write("\n\n(Antwort wurde gekürzt.)");
    }
    res.end();
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Anthropic.RateLimitError
        ? "Claude ist gerade ausgelastet. Versuch es gleich noch einmal."
        : error instanceof Anthropic.AuthenticationError
          ? "Der API-Schlüssel auf dem Server ist ungültig."
          : error instanceof Anthropic.APIError
            ? `Fehler von der Claude API (${error.status ?? "?"}).`
            : "Unbekannter Fehler auf dem Server.";
    if (!res.headersSent) {
      res.status(502).json({ error: message });
    } else {
      res.write(`\n\n(${message})`);
      res.end();
    }
  }
});

app.listen(PORT, () => {
  console.log(`Tutor-Server läuft auf Port ${PORT} mit ${MODEL}`);
});
