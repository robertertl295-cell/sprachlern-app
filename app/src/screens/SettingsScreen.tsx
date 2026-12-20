import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { DEMO } from "../demo";
import { canSpeak, hasFrenchVoice, speakFrench } from "../speech";
import type { Settings } from "../storage";
import { colors } from "../theme";
import { Button, Header } from "../ui";

export function SettingsScreen({ initial, onSave }: { initial: Settings; onSave: (s: Settings) => void }) {
  const [apiUrl, setApiUrl] = useState(initial.apiUrl);
  const [appToken, setAppToken] = useState(initial.appToken);
  const [saved, setSaved] = useState(false);
  const [french, setFrench] = useState(hasFrenchVoice);

  // Stimmen laden im Browser verzögert: nach dem Laden noch einmal nachsehen.
  useEffect(() => {
    if (!canSpeak) return;
    const update = () => setFrench(hasFrenchVoice());
    window.speechSynthesis.addEventListener?.("voiceschanged", update);
    const timer = setTimeout(update, 1200);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", update);
      clearTimeout(timer);
    };
  }, []);
  return (
    <View style={styles.flex}>
      <Header title="Einstellungen" subtitle="Verbindung zum Server" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {DEMO && (
          <Text style={styles.demo}>
            Das ist die Vorschau ohne Server: Tutor, Lückentext und Wörterbuch zeigen feste Beispiele. Trainer, Wortkarten und Listen funktionieren
            wie in der echten App.
          </Text>
        )}
        <View style={styles.card}>
          <Text style={styles.label}>Server-Adresse</Text>
          <TextInput
            style={styles.input}
            value={apiUrl}
            onChangeText={(t) => {
              setApiUrl(t);
              setSaved(false);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!DEMO}
          />
          <Text style={styles.label}>App-Schlüssel (APP_TOKEN vom Server)</Text>
          <TextInput
            style={styles.input}
            value={appToken}
            onChangeText={(t) => {
              setAppToken(t);
              setSaved(false);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            editable={!DEMO}
          />
          <Button
            label={saved ? "Gespeichert" : "Speichern"}
            onPress={() => {
              onSave({ apiUrl: apiUrl.trim(), appToken: appToken.trim() });
              setSaved(true);
            }}
            disabled={DEMO || !apiUrl.trim() || saved}
            style={{ marginTop: 8 }}
          />
        </View>
        {canSpeak && (
          <View style={styles.card}>
            <Text style={styles.label}>Französische Stimme</Text>
            <Text style={styles.muted}>
              {french
                ? "Die App liest mit einer französischen Stimme deines Geräts vor."
                : "Auf diesem Gerät wurde keine französische Stimme gefunden. Mac: Systemeinstellungen › Bedienungshilfen › Gesprochene Inhalte › Systemstimme › Stimmen verwalten › Französisch (z. B. Thomas oder Amélie) laden. iPhone/iPad: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Französisch. Danach die App neu laden."}
            </Text>
            <Button label="Stimme testen" variant="secondary" onPress={() => speakFrench("Bonjour ! Je suis ton tuteur de français.")} />
          </View>
        )}
        <View style={styles.card}>
          <Text style={styles.label}>Tägliche Lernerinnerung</Text>
          <Text style={styles.muted}>Kommt als Nächstes: eine Erinnerung pro Tag um 13:00 Uhr.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 16, maxWidth: 560, width: "100%", alignSelf: "center" },
  card: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16, gap: 8 },
  label: { fontSize: 14, fontWeight: "600", color: colors.grey },
  muted: { fontSize: 14, color: colors.muted },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 10, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.bg },
  demo: { fontSize: 14, color: colors.amber, backgroundColor: colors.amberSoft, borderRadius: 12, padding: 12 },
});
