# Französisch-Tutor

Eine Web-App zum Französischlernen mit Claude als persönlichem Tutor: Einstufung, tägliche Lektion, Gesprächsszene, Korrektur mit Erklärung auf Deutsch und ein gespeicherter Lernstand von Sitzung zu Sitzung.

```
app/      Expo-App (React Native Web, TypeScript), läuft im Browser und auf dem iPhone-Homebildschirm
server/   Node-Server (TypeScript, Express), spricht als einziger mit der Claude API
render.yaml  Blueprint, um beides auf Render zu veröffentlichen
```

## Aufbau der App

Unten gibt es eine Menüleiste mit vier Bereichen:

- **Start**: Kacheln mit Aktivitäten. Der Tutor oben für freies Gespräch, darunter Übungen, die Claude auf deinen Lernstand zuschneidet (Lückentext ist fertig; Dialog lesen, Hörverstehen und Bild beschreiben folgen).
- **Tutor**: Gespräch mit Korrektur und Lernstand.
- **Wörterbuch**: nach Themenblöcken geordnet. Nachschlagen (Wörterbuch mit Geschlecht, Aussprache, Beispielen, Wortfamilie, „Zu Wortkarten“ und „Frag den Tutor“; Redewendungen; falsche Freunde), Verben (Konjugieren üben, unregelmäßige Verben), Wortschatz (Wortkarten mit Wiederholung im Abstand), Alltag (Zahlen, Uhrzeit) und Grammatik-Spickzettel.
- **Einstellungen**: Server-Adresse und App-Schlüssel.

Der API-Schlüssel liegt nur auf dem Server. Die App schickt den Chatverlauf an den Server, der Server ruft Claude auf und streamt die Antwort zurück. Ein `APP_TOKEN` sorgt dafür, dass nur deine App den Server benutzen kann, und `DAILY_LIMIT` begrenzt die Anfragen pro Tag.

## Lokal starten

Voraussetzung: Node.js 22 oder neuer und ein API-Schlüssel aus der [Claude Console](https://console.anthropic.com).

**1. Server**

```bash
cd server
npm install
cp .env.example .env      # ANTHROPIC_API_KEY und ein beliebiges APP_TOKEN eintragen
npm run dev
```

Der Server läuft dann auf http://localhost:3000.

**2. App**

```bash
cd app
npm install
npm run web
```

Im Browser öffnet sich die App. Beim ersten Start unter Einstellungen die Server-Adresse (`http://localhost:3000`) und dein `APP_TOKEN` eintragen.

**Vorschau ohne Server:** `EXPO_PUBLIC_DEMO=1 npm run web` startet die App mit vorgefertigten Tutor-Antworten.

## Veröffentlichen auf Render

1. Auf [render.com](https://render.com) „New → Blueprint“ wählen und dieses Repository verbinden. Render legt zwei Dienste an: `sprachlern-server` und `sprachlern-app`.
2. Beim Server `ANTHROPIC_API_KEY` eintragen. Das `APP_TOKEN` erzeugt Render selbst; du findest es unter „Environment“.
3. Bei der App `EXPO_PUBLIC_API_URL` auf die Adresse des Servers setzen (z. B. `https://sprachlern-server.onrender.com`) und neu bauen.
4. Die App-Adresse in Safari auf dem iPhone öffnen, „Teilen → Zum Home-Bildschirm“, und in den Einstellungen das `APP_TOKEN` eintragen.

Hinweis: Der kostenlose Render-Plan legt den Server nach Inaktivität schlafen; die erste Antwort kann dann bis zu einer Minute dauern.

## Modell und Kosten

Standard ist `claude-opus-5-5`. Über die Umgebungsvariable `CLAUDE_MODEL` lässt sich z. B. `claude-sonnet-5-5` einstellen, das etwa halb so viel kostet. Der Tutor-Prompt steht in [`server/prompts/tutor.md`](server/prompts/tutor.md) und wird per Prompt Caching günstiger abgerechnet.

## Nächste Schritte

- Lernerinnerung einmal täglich um 13:00 Uhr per Web Push
- Lehrplan des Einstiegsblocks als feste Tagesbausteine
- Themenwortschatz mit Bildern, Datum und Geld, Aussprache aufnehmen
- Weitere Übungen: Dialog lesen, Hörverstehen, Bild beschreiben
- Navigation auf Expo Router umstellen
