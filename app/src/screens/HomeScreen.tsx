import type { ComponentType } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ChatIcon, ClozeIcon, DialogIcon, ListenIcon, PictureIcon } from "../icons";
import { colors } from "../theme";

type Activity = {
  key: string;
  title: string;
  description: string;
  Icon: ComponentType<{ color: string; size?: number }>;
  color: string;
  bg: string;
  ready: boolean;
};

const ACTIVITIES: Activity[] = [
  { key: "cloze", title: "Lückentext", description: "Wörter einsetzen, sofort prüfen", Icon: ClozeIcon, color: colors.blue, bg: colors.blueSoft, ready: true },
  { key: "dialog", title: "Dialog lesen", description: "Lesen und analysieren", Icon: DialogIcon, color: colors.red, bg: colors.redSoft, ready: false },
  { key: "listen", title: "Hörverstehen", description: "Zuhören, Fragen lösen", Icon: ListenIcon, color: colors.green, bg: colors.greenSoft, ready: false },
  { key: "picture", title: "Bild beschreiben", description: "Schreiben mit Korrektur", Icon: PictureIcon, color: colors.amber, bg: colors.amberSoft, ready: false },
];

/** Liest „Woche/Tag“ und „Niveau“ aus dem Lernstand-Block, falls vorhanden. */
function progressLine(lernstand: string | null): string {
  if (!lernstand) return "Noch keine Einstufung · starte mit dem Tutor";
  const week = lernstand.match(/Woche\/Tag:\s*([^\n·]+)/)?.[1]?.trim();
  const level = lernstand.match(/Niveau:\s*([^\n·]+)/)?.[1]?.trim();
  return [week && `Woche/Tag ${week}`, level && `Niveau ${level}`].filter(Boolean).join(" · ") || "Lernstand gespeichert";
}

export function HomeScreen({
  lernstand,
  onOpenTutor,
  onOpenActivity,
}: {
  lernstand: string | null;
  onOpenTutor: () => void;
  onOpenActivity: (key: string) => void;
}) {
  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
      <View style={styles.greeting}>
        <Text style={styles.progress}>{progressLine(lernstand)}</Text>
        <Text style={styles.hello}>Bonjour, Robert !</Text>
      </View>

      <Pressable role="button" onPress={onOpenTutor} style={styles.tutor}>
        <View style={styles.tutorIcon}>
          <ChatIcon color="#fff" size={28} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.tutorTitle}>Mit dem Tutor sprechen</Text>
          <Text style={styles.tutorText}>Gespräch, Rollenspiel und Fragen</Text>
        </View>
      </Pressable>

      <View style={styles.sectionHead}>
        <Text style={styles.section}>Übungen</Text>
        <Text style={styles.muted}>auf dich zugeschnitten</Text>
      </View>
      <View style={styles.grid}>
        {ACTIVITIES.map((a) => (
          <Pressable
            key={a.key}
            role="button"
            accessibilityLabel={a.ready ? a.title : `${a.title}, bald verfügbar`}
            disabled={!a.ready}
            onPress={() => onOpenActivity(a.key)}
            style={[styles.tile, { backgroundColor: a.bg }]}
          >
            <View style={styles.tileTop}>
              <a.Icon color={a.color} size={26} />
              {!a.ready && <Text style={styles.soon}>Bald</Text>}
            </View>
            <Text style={styles.tileTitle}>{a.title}</Text>
            <Text style={styles.tileText}>{a.description}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 18, maxWidth: 720, width: "100%", alignSelf: "center" },
  greeting: { gap: 4, paddingTop: 8 },
  progress: { fontSize: 14, color: colors.muted },
  hello: { fontSize: 32, fontWeight: "700", color: colors.ink },
  tutor: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.blue, borderRadius: 20, padding: 20 },
  tutorIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  tutorTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  tutorText: { color: "#fff", opacity: 0.9, fontSize: 14, marginTop: 2 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  section: { fontSize: 20, fontWeight: "700", color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { flexBasis: "47%", flexGrow: 1, minHeight: 120, borderRadius: 16, padding: 16, gap: 8 },
  tileTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  soon: { fontSize: 12, fontWeight: "600", color: colors.muted, backgroundColor: "rgba(255,255,255,0.8)", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  tileTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  tileText: { fontSize: 13, color: colors.muted },
});
