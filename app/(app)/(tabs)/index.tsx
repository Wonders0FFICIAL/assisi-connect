import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useActiveStudent, useBirthdays, useCirculars, useEvents, useExams, useFees, useNotifications, usePerformance } from "../../../src/api/hooks";
import { Logo } from "../../../src/art/Logo";
import { useRefresh } from "../../../src/lib/refresh";
import { AlertBanner } from "../../../src/ui/AlertBanner";
import { BannerCarousel, type Banner } from "../../../src/ui/Banners";
import { daysFromToday, inDays, fmtShort, inr, relative, today, dayName, parse } from "../../../src/lib/dates";
import { MODULES } from "../../../src/modules";
import { useSession } from "../../../src/store/session";
import { colors, fonts, radius, shadow, space, tones } from "../../../src/theme";
import { Card, IconTile, Pill, SectionTitle, Skeleton, SkeletonList, T, Tap } from "../../../src/ui/primitives";
import { StudentSwitcher } from "../../../src/ui/StudentSwitcher";

export default function Home() {
  const insets = useSafeAreaInsets();
  const narrow = useWindowDimensions().width < 360;
  const parent = useSession((s) => s.parent);
  const read = useSession((s) => s.read);
  const { student } = useActiveStudent();
  const cq = useCirculars(), eq = useEvents(), pq = usePerformance(), xq = useExams(), fq = useFees(), bq = useBirthdays();
  const circulars = cq.data ?? [];
  const events = eq.data ?? [];
  const perf = pq.data;
  const exams = xq.data;
  const fees = fq.data;
  const birthdays = (bq.data ?? []).filter((b) => b.date === today());
  const loadingTop = !!student && (cq.isLoading || xq.isLoading || fq.isLoading || bq.isLoading);
  const loadingStats = !!student && (pq.isLoading || xq.isLoading || fq.isLoading);
  const notifs = useNotifications().data ?? [];

  const notifRead = useSession((s) => s.notifRead);
  const unreadNotifs = notifs.filter((n) => !n.read && !notifRead.includes(n.id)).length;
  const unreadCirculars = circulars.filter((c) => !read.includes(c.id)).length;
  const hero = circulars.find((c) => c.pinned) ?? circulars[0];
  const nextExam = exams?.upcoming[0];
  const due = fees?.installments.find((i) => i.status === "due" || i.status === "overdue");
  const upcoming = events.filter((e) => daysFromToday(e.endDate ?? e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const { refreshing, onRefresh } = useRefresh();

  const banners: Banner[] = [];
  if (hero) banners.push({ id: "circular", tag: hero.important ? "IMPORTANT" : "LATEST CIRCULAR", title: hero.title, cta: "Read circular", href: "/circulars/[id]", params: { id: hero.id }, gradient: ["#F7CF74", "#E8AB3E", "#D18D1F"], ink: "#2B1B06", tagBg: "rgba(255,255,255,0.85)", tagFg: colors.goldDeep, ctaBg: "#2B1B06", ctaFg: colors.white, art: "school" });
  if (birthdays.length > 0) banners.push({ id: "bday", tag: "BIRTHDAY TODAY", title: birthdays.length === 1 ? `Wish ${birthdays[0].name.split(" ")[0]} a happy birthday` : `${birthdays.length} classmates celebrate today`, cta: "See who", href: "/birthdays", gradient: ["#FBDDE2", "#F3AFBC", "#DB7B91"], ink: "#4A1626", tagBg: "rgba(255,255,255,0.85)", tagFg: colors.rose, ctaBg: "#4A1626", ctaFg: colors.white, art: "balloon" });
  if (nextExam) banners.push({ id: "exam", tag: "EXAM COUNTDOWN", title: `${nextExam.subject} ${nextExam.title}`, sub: `${relative(nextExam.date)} · ${nextExam.time}`, cta: "View schedule", href: "/exams", gradient: ["#D6E8F7", "#A5C8E6", "#6597C9"], ink: "#0F2F4F", tagBg: "rgba(255,255,255,0.85)", tagFg: colors.sky, ctaBg: "#0F2F4F", ctaFg: colors.white, art: "book" });
  if (upcoming[0]) banners.push({ id: "event", tag: upcoming[0].type === "holiday" ? "HOLIDAY AHEAD" : "COMING UP", title: upcoming[0].title, sub: `${relative(upcoming[0].date)} · ${fmtShort(upcoming[0].date)}`, cta: "Open calendar", href: "/calendar", gradient: ["#EBD0F0", "#C494CE", "#94559F"], ink: "#2E0F2B", tagBg: "rgba(255,255,255,0.85)", tagFg: colors.plum, ctaBg: "#2E0F2B", ctaFg: colors.white, art: "party" });
  if (due) banners.push({ id: "fees", tag: daysFromToday(due.dueDate) < 0 ? "OVERDUE" : "FEES DUE SOON", title: `${inr(due.amount)} · ${due.title}`, sub: `Due ${fmtShort(due.dueDate)} (${inDays(due.dueDate)})`, cta: "View fees", href: "/fees", gradient: ["#3B2A1D", "#5E3B22", "#8D4A26"], ink: colors.white, tagBg: colors.goldSoft, tagFg: colors.goldDeep, ctaBg: colors.goldBright, ctaFg: "#2B1B06", art: "coin" });

  const displayName = parent?.name || "Parent";

  return (
    <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.gold]} />} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 130 + insets.bottom, gap: space.xl }}>
      <AlertBanner />
      {/* Header */}
      <View style={[styles.pad, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
        <View style={styles.logo}><Logo size={30} /></View>
        <View style={{ flex: 1 }}>
          <T v="small">Parent Portal</T>
          <T v="title" numberOfLines={2} style={{ fontSize: 20, lineHeight: 25 }}>{displayName}</T>
        </View>
        <Tap onPress={() => router.push("/notifications")} accessibilityLabel={`Notifications, ${unreadNotifs} unread`} style={styles.bell}>
          <Ionicons name="notifications-outline" size={22} color={colors.ink} />
          {unreadNotifs > 0 && <View style={styles.badge}><T v="caption" style={styles.badgeText}>{unreadNotifs}</T></View>}
        </Tap>
      </View>

      {student ? (
        <View style={styles.pad}><StudentSwitcher /></View>
      ) : (
        <View style={styles.pad}>
          <Card tone="alt" onPress={() => router.push("/add-child")} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <IconTile name="person-add-outline" tone="gold" size={46} />
            <View style={{ flex: 1 }}><T v="heading">Add your child</T><T v="small">Link a student to see their circulars, fees and results.</T></View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
          </Card>
        </View>
      )}

      {/* Banners */}
      {loadingTop ? <View style={styles.pad}><Skeleton h={178} style={{ borderRadius: radius.xl }} /></View> : banners.length > 0 && <BannerCarousel banners={banners} />}

      {/* Today strip */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: -8 }} contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: 8, paddingBottom: 24, gap: 10 }}>
          {loadingStats ? [0, 1, 2].map((i) => <Skeleton key={i} h={96} w={140} style={{ borderRadius: radius.lg }} />) : <>
          <Stat icon="checkmark-circle" tone="sage" label="Attendance" value={perf?.daysTotal ? `${Math.round(perf.attendance * 100)}%` : "-"} sub={perf?.daysTotal ? `${perf.daysPresent}/${perf.daysTotal} days` : "Not marked yet"} onPress={() => router.push("/performance")} />
          <Stat icon="document-text" tone="terracotta" label="Next exam" value={nextExam ? nextExam.subject : "None"} sub={nextExam ? relative(nextExam.date) : "All clear"} onPress={() => router.push("/exams")} />
          <Stat icon="wallet" tone="gold" label="Fees due" value={due ? inr(due.amount) : "Nil"} sub={due ? relative(due.dueDate) : "All paid"} onPress={() => router.push("/fees")} />
          </>}
        </ScrollView>
      </View>

      {/* Modules */}
      <View style={[styles.pad, { gap: 12 }]}>
        <SectionTitle title="Explore" />
        <View style={styles.grid}>
          {MODULES.filter((m) => m.home !== false).map((m) => {
            const badge = m.id === "circulars" ? unreadCirculars : 0;
            return (
              <Tap key={m.id} onPress={() => router.push(m.href as never)} accessibilityLabel={m.label} style={styles.gridItem}>
                <View>
                  <IconTile name={m.icon} tone={m.tone} size={56} />
                  {badge > 0 && <View style={[styles.badge, { top: -5, right: -5 }]}><T v="caption" style={styles.badgeText}>{badge}</T></View>}
                </View>
                <T v="caption" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: narrow ? 10 : 11.5 }}>{m.label}</T>
              </Tap>
            );
          })}
        </View>
      </View>

      {/* Coming up */}
      <View style={[styles.pad, { gap: 12 }]}>
        <SectionTitle title="Coming up" action="Calendar" onAction={() => router.push("/calendar")} />
        {eq.isLoading && student ? <SkeletonList n={3} h={72} /> : upcoming.map((e) => {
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
              <View style={{ alignSelf: "center" }}><Pill label={e.type.toUpperCase()} tone={tone} /></View>
            </Card>
          );
        })}
      </View>

      {/* Birthdays */}
      {birthdays.length > 0 && (
        <View style={styles.pad}>
          <Tap onPress={() => router.push("/birthdays")} accessibilityLabel="Birthdays today" style={styles.bdayShadow}>
            <View style={styles.bdayClip}>
              <LinearGradient colors={["#F6E3F2", "#F9D9E0"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={{ flexDirection: "row", paddingLeft: 10 }}>
                {birthdays.slice(0, 3).map((b, i) => (
                  <View key={b.id} style={[styles.bdayAvatar, { marginLeft: i ? -12 : 0, backgroundColor: [colors.plum, colors.rose, colors.gold][i % 3] }]}>
                    <T v="heading" style={{ color: colors.white, fontSize: 14, lineHeight: 20 }}>{b.name[0]}</T>
                  </View>
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T v="label" style={{ color: colors.plum }}>BIRTHDAYS TODAY</T>
                <T v="heading" numberOfLines={1} style={{ fontSize: 15 }}>{birthdays.slice(0, 2).map((b) => b.name.split(" ")[0]).join(" & ")}{birthdays.length > 2 ? ` +${birthdays.length - 2}` : ""}</T>
                <T v="small" numberOfLines={1}>Class {student?.grade} classmates</T>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.plum} />
            </View>
          </Tap>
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
      {/* Long values (e.g. "Mathematics", "Computer Science") shrink and wrap instead of being cut off. */}
      <T v="title" numberOfLines={2} style={{ fontSize: value.length > 10 && !value.includes(" ") ? 16 : value.length > 8 ? 17 : 21, lineHeight: value.length > 8 ? 21 : 26 }}>{value}</T>
      <T v="small" numberOfLines={2} style={{ fontSize: 12 }}>{sub}</T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: space.xl },
  logo: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  bell: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  badgeText: { color: colors.white, fontSize: 10, lineHeight: 12, textAlign: "center", includeFontPadding: false },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.terracotta, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.bg },
  stat: { width: 150, gap: 6, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, ...shadow.card },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 18 },
  gridItem: { width: "25%", alignItems: "center", gap: 8 },
  bdayShadow: { borderRadius: radius.xl, backgroundColor: colors.surface, ...shadow.card },
  bdayClip: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: radius.xl, overflow: "hidden" },
  bdayAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderColor: "#FFF" },
  dateBox: { width: 54, height: 58, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
