import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { useActiveStudent, useBirthdays } from "../../src/api/hooks";
import type { Birthday } from "../../src/api/types";
import { Rings } from "../../src/art/BannerArt";
import { daysFromToday, dayName, parse, relative, fmtShort } from "../../src/lib/dates";
import { colors, radius, shadow, tones } from "../../src/theme";
import { Card, Empty, Pill, Screen, SectionTitle, SkeletonList, Stagger, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const AVATAR = [colors.plum, colors.rose, colors.gold, colors.sky, colors.sage, colors.terracotta];
const color = (b: Birthday) => AVATAR[(b.name.charCodeAt(0) + b.name.length) % AVATAR.length];
const initials = (n: string) => n.split(" ").map((x) => x[0]).slice(0, 2).join("");

export default function Birthdays() {
  const q = useBirthdays();
  const { student } = useActiveStudent();
  const data = q.data ?? [];
  const days = (b: Birthday) => daysFromToday(b.date);
  const todays = data.filter((b) => days(b) === 0);
  const week = data.filter((b) => days(b) > 0 && days(b) <= 7);
  const later = data.filter((b) => days(b) > 7);
  let idx = 0;

  return (
    <Screen state={q} title="Birthdays" subtitle={student ? `All of Class ${student.grade}` : undefined} skeleton={<SkeletonList n={4} h={76} />}>
      <StudentSwitcher />
      {/* Summary */}
      <View style={styles.heroShadow}>
        <View style={styles.heroClip}>
          <LinearGradient colors={["#B77BAF", "#8F4E8A", "#6E3A6A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={{ position: "absolute", right: -50, top: -60 }} pointerEvents="none"><Rings size={220} /></View>
          <T v="label" style={{ color: "rgba(255,255,255,0.75)" }}>CLASS {student?.grade ?? ""} · ALL SECTIONS</T>
          <T v="display" style={{ color: colors.white, fontSize: 30, lineHeight: 36 }}>{todays.length ? `${todays.length} ${todays.length === 1 ? "birthday" : "birthdays"} today` : week.length ? `${week.length} this week` : "Nothing this week"}</T>
          <T v="small" style={{ color: "rgba(255,255,255,0.85)" }}>{data.length} upcoming in the next few months</T>
        </View>
      </View>

      {data.length === 0 ? <Empty icon="gift-outline" title="No birthdays soon" hint="Birthdays of children in the same class appear here." /> : (
        <>
          {todays.length > 0 && <SectionTitle title="Today" />}
          {todays.map((b) => (
            <Stagger key={b.id} index={idx++}>
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: tones.plum.bg, borderWidth: 1, borderColor: "#EBD3E7" }}>
                <View style={[styles.avatar, { width: 56, height: 56, borderRadius: 28, backgroundColor: color(b) }]}><T v="title" style={{ color: colors.white, fontSize: 20, lineHeight: 26 }}>{initials(b.name)}</T></View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <T v="heading" numberOfLines={1}>{b.name}</T>
                  <T v="small">Class {b.grade}-{b.section}</T>
                </View>
                <View style={{ alignSelf: "center" }}><Pill label="TODAY" tone="plum" solid /></View>
              </Card>
            </Stagger>
          ))}
          {week.length > 0 && <SectionTitle title="This week" />}
          {week.map((b) => <Row key={b.id} b={b} i={idx++} />)}
          {later.length > 0 && <SectionTitle title="Later" />}
          {later.map((b) => <Row key={b.id} b={b} i={idx++} />)}
        </>
      )}
    </Screen>
  );
}

function Row({ b, i }: { b: Birthday; i: number }) {
  const d = parse(b.date);
  return (
    <Stagger index={i}>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12 }}>
        <View style={[styles.avatar, { width: 46, height: 46, borderRadius: 23, backgroundColor: color(b) }]}><T v="heading" style={{ color: colors.white, fontSize: 15, lineHeight: 20 }}>{initials(b.name)}</T></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="heading" numberOfLines={1} style={{ fontSize: 14.5 }}>{b.name}</T>
          <T v="small">Class {b.grade}-{b.section}</T>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <T v="heading" style={{ fontSize: 14.5 }}>{fmtShort(b.date)}</T>
          <T v="caption">{daysFromToday(b.date) <= 7 ? `${dayName(b.date)} · ${relative(b.date)}` : dayName(b.date)}</T>
        </View>
      </Card>
    </Stagger>
  );
}

const styles = StyleSheet.create({
  heroShadow: { borderRadius: radius.xl, backgroundColor: colors.surface, ...shadow.card },
  heroClip: { borderRadius: radius.xl, overflow: "hidden", padding: 22, gap: 4 },
  avatar: { alignItems: "center", justifyContent: "center" },
});
