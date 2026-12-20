import { StatusBar } from "expo-status-bar";
import { type ComponentType, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { DEMO } from "./src/demo";
import { BookIcon, ChatIcon, GearIcon, HomeIcon } from "./src/icons";
import { ChatScreen } from "./src/screens/ChatScreen";
import { ClozeScreen } from "./src/screens/ClozeScreen";
import { DictionaryScreen } from "./src/screens/DictionaryScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { type Settings, storage } from "./src/storage";
import { colors } from "./src/theme";

type Tab = "home" | "tutor" | "dictionary" | "settings";

const TABS: { key: Tab; label: string; Icon: ComponentType<{ color: string; size?: number }> }[] = [
  { key: "home", label: "Start", Icon: HomeIcon },
  { key: "tutor", label: "Tutor", Icon: ChatIcon },
  { key: "dictionary", label: "Wörterbuch", Icon: BookIcon },
  { key: "settings", label: "Einstellungen", Icon: GearIcon },
];

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [lernstand, setLernstand] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [activity, setActivity] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<{ text: string; id: number } | null>(null);

  useEffect(() => {
    (async () => {
      const [s, l] = await Promise.all([storage.loadSettings(), storage.loadLernstand()]);
      setSettings(s);
      setLernstand(l);
      // Ohne App-Schlüssel kann die App den Server nicht erreichen: zuerst die Einstellungen zeigen.
      if (!DEMO && !s.appToken) setTab("settings");
    })();
  }, []);

  if (!settings) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.blue} />
      </View>
    );
  }

  function updateLernstand(l: string) {
    setLernstand(l);
    storage.saveLernstand(l);
  }

  function askTutor(text: string) {
    setPrefill({ text, id: Date.now() });
    setTab("tutor");
  }

  // Eine Übung füllt den ganzen Bildschirm; zurück geht es über den Pfeil oben links.
  if (activity === "cloze") {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <ClozeScreen settings={settings} lernstand={lernstand} onBack={() => setActivity(null)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      {DEMO && <Text style={styles.demo}>Vorschau ohne Server: Tutor, Lückentext und Wörterbuch zeigen Beispiele.</Text>}
      <View style={styles.flex}>
        {tab === "home" && <HomeScreen lernstand={lernstand} onOpenTutor={() => setTab("tutor")} onOpenActivity={setActivity} />}
        {tab === "tutor" && <ChatScreen settings={settings} lernstand={lernstand} onLernstand={updateLernstand} prefill={prefill} />}
        {tab === "dictionary" && <DictionaryScreen settings={settings} onAskTutor={askTutor} />}
        {tab === "settings" && (
          <SettingsScreen
            initial={settings}
            onSave={(s) => {
              setSettings(s);
              storage.saveSettings(s);
            }}
          />
        )}
      </View>
      <View style={styles.tabBar} role="tablist">
        {TABS.map(({ key, label, Icon }) => {
          const active = tab === key;
          const color = active ? colors.blue : "#6b7280";
          return (
            <Pressable key={key} role="tab" aria-selected={active} accessibilityLabel={label} onPress={() => setTab(key)} style={styles.tabItem}>
              <Icon color={color} size={24} />
              <Text style={[styles.tabLabel, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  screen: { flex: 1, backgroundColor: colors.soft },
  demo: { backgroundColor: colors.amberSoft, color: "#78350f", fontSize: 13, textAlign: "center", paddingVertical: 6, paddingHorizontal: 12 },
  tabBar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg, paddingTop: 6, paddingBottom: 8 },
  tabItem: { flex: 1, alignItems: "center", gap: 3, minHeight: 50, justifyContent: "center" },
  tabLabel: { fontSize: 11, fontWeight: "600" },
});
