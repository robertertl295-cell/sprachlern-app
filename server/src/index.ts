import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { lookUp } from "./dictionary.js";
import { createCloze } from "./exercise.js";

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

// Prüft App-Schlüssel und Tageslimit für alle /api-Anfragen.
function guard(req: Request, res: Response, next: NextFunction) {
  if (APP_TOKEN && req.get("x-app-token") !== APP_TOKEN) {
    res.status(401).json({ error: "Falscher oder fehlender App-Schlüssel." });
    return;
  }
  if (!withinDailyLimit()) {
    res.status(429).json({ error: "Tageslimit erreicht. Morgen geht es weiter." });
    return;
  }
  next();
}
app.use("/api", guard);

function errorMessage(error: unknown): string {
  return error instanceof Anthropic.RateLimitError
    ? "Claude ist gerade ausgelastet. Versuch es gleich noch einmal."
    : error instanceof Anthropic.AuthenticationError
      ? "Der API-Schlüssel auf dem Server ist ungültig."
      : error instanceof Anthropic.APIError
        ? `Fehler von der Claude API (${error.status ?? "?"}).`
        : error instanceof Error
          ? error.message
          : "Unbekannter Fehler auf dem Server.";
}

// Erstellt einen Lückentext passend zu Thema und Lernstand.
app.post("/api/exercise/cloze", async (req, res) => {
  const { topic, focus, lernstand } = req.body ?? {};
  const asText = (v: unknown) => (typeof v === "string" ? v.slice(0, 2000) : undefined);
  try {
    const cloze = await createCloze(client, MODEL, TUTOR_PROMPT, {
      topic: asText(topic),
      focus: asText(focus),
      lernstand: asText(lernstand) ?? null,
    });
    res.json(cloze);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: errorMessage(error) });
  }
});

// Schlägt ein deutsches oder französisches Wort nach.
app.post("/api/dictionary", async (req, res) => {
  const word = typeof req.body?.word === "string" ? req.body.word.trim().slice(0, 80) : "";
  if (!word) {
    res.status(400).json({ error: "Bitte ein Wort eingeben." });
    return;
  }
  try {
    res.json(await lookUp(client, MODEL, word));
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: errorMessage(error) });
  }
});

// Nimmt den bisherigen Chat entgegen und streamt die Antwort des Tutors als reinen Text zurück.
app.post("/api/chat", async (req, res) => {
  const messages = req.body?.messages;
  if (!isChatMessages(messages)) {
    res.status(400).json({ error: "Ungültiger Chatverlauf." });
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
    const message = errorMessage(error);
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
