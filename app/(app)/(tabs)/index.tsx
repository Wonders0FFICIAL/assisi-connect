import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useActiveStudent, useBirthdays, useCirculars, useEvents, useExams, useFees, useNotifications, usePerformance } from "../../../src/api/hooks";
import { HeroArt } from "../../../src/art/HeroArt";
import { Logo } from "../../../src/art/Logo";
import { daysFromToday, fmtShort, inr, relative, today, dayName, parse } from "../../../src/lib/dates";
import { MODULES } from "../../../src/modules";
import { useSession } from "../../../src/store/session";
import { colors, fonts, radius, shadow, space, tones } from "../../../src/theme";
import { Card, IconTile, Pill, SectionTitle, T, Tap } from "../../../src/ui/primitives";
import { StudentSwitcher } from "../../../src/ui/StudentSwitcher";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home() {
  const insets = useSafeAreaInsets();
  const parent = useSession((s) => s.parent);
  const read = useSession((s) => s.read);
  const { student } = useActiveStudent();
  const circulars = useCirculars().data ?? [];
  const events = useEvents().data ?? [];
  const perf = usePerformance().data;
  const exams = useExams().data;
  const fees = useFees().data;
  const birthdays = (useBirthdays().data ?? []).filter((b) => b.date === today());
  const notifs = useNotifications().data ?? [];

  const unreadNotifs = notifs.filter((n) => !n.read).length;
  const unreadCirculars = circulars.filter((c) => !read.includes(c.id)).length;
  const hero = circulars.find((c) => c.pinned) ?? circulars[0];
  const nextExam = exams?.upcoming[0];
  const due = fees?.installments.find((i) => i.status === "due" || i.status === "overdue");
  const upcoming = events.filter((e) => daysFromToday(e.endDate ?? e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const firstName = parent?.name.split(" ")[0] ?? "there";

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 130 + insets.bottom, gap: space.xl }}>
      {/* Header */}
      <View style={[styles.pad, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
        <View style={styles.logo}><Logo size={30} /></View>
        <View style={{ flex: 1 }}>
          <T v="small">{greeting()}</T>
          <T v="title" numberOfLines={1}>{firstName} 👋</T>
        </View>
        <Tap onPress={() => router.push("/notifications")} accessibilityLabel={`Notifications, ${unreadNotifs} unread`} style={styles.bell}>
          <Ionicons name="notifications-outline" size={22} color={colors.ink} />
          {unreadNotifs > 0 && <View style={styles.badge}><T v="caption" style={{ color: colors.white, fontSize: 10 }}>{unreadNotifs}</T></View>}
        </Tap>
      </View>

      <View style={styles.pad}><StudentSwitcher /></View>

      {/* Hero */}
      {hero && (
        <View style={styles.pad}>
          <Tap onPress={() => router.push({ pathname: "/circulars/[id]", params: { id: hero.id } })} style={styles.hero}>
            <LinearGradient colors={["#F4C763", "#E3A233", "#CF8A1E"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={styles.heroArt} pointerEvents="none"><HeroArt width={300} height={150} /></View>
            <View style={{ gap: 10, maxWidth: "68%" }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <View style={styles.heroTag}><T v="label" style={{ color: colors.goldDeep, fontSize: 9.5 }}>{hero.important ? "IMPORTANT" : "LATEST"}</T></View>
              </View>
              <T v="title" style={{ color: "#2B1B06", fontSize: 23, lineHeight: 28 }} numberOfLines={3}>{hero.title}</T>
              <View style={styles.heroCta}>
                <T v="caption" style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 12.5 }}>Read circular</T>
                <Ionicons name="arrow-forward" size={14} color={colors.white} />
              </View>
            </View>
          </Tap>
        </View>
      )}

      {/* Today strip */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 10 }}>
          <Stat icon="checkmark-circle" tone="sage" label="Attendance" value={perf ? `${Math.round(perf.attendance * 100)}%` : "—"} sub={perf ? `${perf.daysPresent}/${perf.daysTotal} days` : ""} onPress={() => router.push("/performance")} />
          <Stat icon="document-text" tone="terracotta" label="Next exam" value={nextExam ? nextExam.subject : "None"} sub={nextExam ? relative(nextExam.date) : "All clear"} onPress={() => router.push("/exams")} />
          <Stat icon="wallet" tone="gold" label="Fees due" value={due ? inr(due.amount) : "Nil"} sub={due ? relative(due.dueDate) : "All paid"} onPress={() => router.push("/fees")} />
        </ScrollView>
      </View>

      {/* Modules */}
      <View style={[styles.pad, { gap: 12 }]}>
        <SectionTitle title="Explore" />
        <View style={styles.grid}>
          {MODULES.map((m) => {
            const badge = m.id === "circulars" ? unreadCirculars : 0;
            return (
              <Tap key={m.id} onPress={() => router.push(m.href as never)} accessibilityLabel={m.label} style={styles.gridItem}>
                <View>
                  <IconTile name={m.icon} tone={m.tone} size={56} />
                  {badge > 0 && <View style={[styles.badge, { top: -5, right: -5 }]}><T v="caption" style={{ color: colors.white, fontSize: 10 }}>{badge}</T></View>}
                </View>
                <T v="caption" numberOfLines={1} style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 11.5 }}>{m.label}</T>
              </Tap>
            );
          })}
        </View>
      </View>

      {/* Coming up */}
      <View style={[styles.pad, { gap: 12 }]}>
        <SectionTitle title="Coming up" action="Calendar" onAction={() => router.push("/calendar")} />
        {upcoming.map((e) => {
          const d = parse(e.date);
          const tone = e.type === "holiday" ? "sage" : e.type === "exam" ? "terracotta" : e.type === "ptm" ? "plum" : "gold";
          return (
            <Card key={e.id} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12 }} onPress={() => router.push("/calendar")}>
              <View style={[styles.dateBox, { backgroundColor: tones[tone].bg }]}>
                <T v="label" style={{ color: tones[tone].fg, fontSize: 9.5 }}>{dayName(e.date).toUpperCase()}</T>
                <T v="title" style={{ color: tones[tone].fg, fontSize: 22, lineHeight: 26 }}>{d.getDate()}</T>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T v="heading" numberOfLines={1}>{e.title}</T>
                <T v="small" numberOfLines={1}>{e.note ?? relative(e.date)}</T>
              </View>
              <Pill label={e.type.toUpperCase()} tone={tone} />
            </Card>
          );
        })}
      </View>

      {/* Birthdays */}
      {birthdays.length > 0 && (
        <View style={styles.pad}>
          <Card tone="alt" onPress={() => router.push("/birthdays")} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <IconTile name="gift" tone="plum" size={48} />
            <View style={{ flex: 1 }}>
              <T v="heading">Birthdays today 🎉</T>
              <T v="small" numberOfLines={2}>{birthdays.map((b) => b.name.split(" ")[0]).join(", ")} in your child’s class</T>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
          </Card>
        </View>
      )}
    </ScrollView>
  );
}

function Stat({ icon, tone, label, value, sub, onPress }: { icon: keyof typeof Ionicons.glyphMap; tone: keyof typeof tones; label: string; value: string; sub: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={styles.stat}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Ionicons name={icon} size={15} color={tones[tone].fg} />
        <T v="label" style={{ fontSize: 9.5 }}>{label.toUpperCase()}</T>
      </View>
      <T v="title" numberOfLines={1} style={{ fontSize: 21, lineHeight: 26 }}>{value}</T>
      <T v="small" numberOfLines={1} style={{ fontSize: 12 }}>{sub}</T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: space.xl },
  logo: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  bell: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.terracotta, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.bg },
  hero: { borderRadius: radius.xl, padding: 22, minHeight: 176, overflow: "hidden", justifyContent: "center", ...shadow.float },
  heroArt: { position: "absolute", right: -30, bottom: 0 },
  heroTag: { backgroundColor: "rgba(255,255,255,0.85)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  heroCta: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#2B1B06", paddingHorizontal: 14, height: 34, borderRadius: radius.pill },
  stat: { width: 150, gap: 6, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, ...shadow.card },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 18 },
  gridItem: { width: "25%", alignItems: "center", gap: 8 },
  dateBox: { width: 54, height: 58, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
