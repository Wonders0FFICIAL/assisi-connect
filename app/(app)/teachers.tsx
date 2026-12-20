import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useStudents, useTeachers } from "../../src/api/hooks";
import type { Student, Teacher } from "../../src/api/types";
import { DEPARTMENT_ORDER, sortFaculty, tier } from "../../src/lib/faculty";
import { colors, fonts, radius, tones, type Tone } from "../../src/theme";
import { Card, Chip, Empty, Pill, Screen, SectionTitle, SkeletonList, Stagger, T } from "../../src/ui/primitives";

const SUBJECT_TONE: Record<string, Tone> = { English: "plum", Leadership: "gold", Music: "rose", Dance: "rose", Robotics: "sky", Library: "sage", "Health and Wellness": "sage", "Special Education": "terracotta", Science: "sage", Mathematics: "sky", Physics: "terracotta", Chemistry: "gold", Biology: "sage", "Social Science": "gold", Malayalam: "plum", Hindi: "rose", "Computer Science": "sky", Crafts: "terracotta", Arts: "plum", PE: "sage" };
const toneOf = (subject: string): Tone => SUBJECT_TONE[subject] ?? "gold";
const initials = (n: string) => n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(" ").map((x) => x[0]).slice(0, 2).join("");
const classOf = (s: Student) => `${s.grade}-${s.section}`;

export default function Teachers() {
  const tq = useTeachers();
  const kids = useStudents().data ?? [];
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(true);
  const [dept, setDept] = useState("All");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sortFaculty(tq.data ?? [])
      .map((t) => ({ t, kids: kids.filter((k) => t.classes.includes(classOf(k))) }))
      .filter((r) => (!mine || r.kids.length > 0 || r.t.leadership) && (dept === "All" || r.t.department === dept) && (!needle || `${r.t.name} ${r.t.subject} ${r.t.department} ${r.t.titles.join(" ")}`.toLowerCase().includes(needle)));
  }, [tq.data, kids, q, mine, dept]);
  const leaders = rows.filter((r) => tier(r.t) < 3);
  const teaching = rows.filter((r) => tier(r.t) === 3 && r.kids.length > 0);
  const others = rows.filter((r) => tier(r.t) === 3 && r.kids.length === 0);
  const depts = useMemo(() => { const have = new Set((tq.data ?? []).filter((t) => tier(t) === 3).map((t) => t.department)); return ["All", ...DEPARTMENT_ORDER.filter((d) => have.has(d)), ...Array.from(have).filter((d) => !DEPARTMENT_ORDER.includes(d))]; }, [tq.data]);
  let idx = 0;
  const names = kids.map((k) => k.name.split(" ")[0]).join(" & ");

  return (
    <Screen state={tq} title="Faculty" subtitle={tq.data ? `${tq.data.length} staff at Assisi` : undefined} skeleton={<SkeletonList n={5} h={84} />}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line }}>
        <Ionicons name="search" size={18} color={colors.inkFaint} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search by name, subject or title" placeholderTextColor={colors.inkFaint} accessibilityLabel="Search faculty" style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink, outlineStyle: "none" } as object} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label="All staff" active={!mine} onPress={() => setMine(false)} />
        <Chip label={kids.length > 1 ? "My children’s" : "My child’s"} active={mine} onPress={() => setMine(true)} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }}>
        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20 }}>
          {depts.map((d) => <Chip key={d} label={d === "All" ? "All departments" : d} active={dept === d} onPress={() => setDept(d)} />)}
        </View>
      </ScrollView>
      {kids.length > 0 && !mine && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="school" size={15} color={colors.sage} />
          <T v="small" style={{ flex: 1 }}>The green tag shows who teaches {names}.</T>
        </View>
      )}

      {rows.length === 0 ? <Empty icon="people-outline" title="No faculty found" hint="Try a different name or subject." /> : (
        <>
          {teaching.length > 0 && <SectionTitle title={`Teaching ${names || "your child"}`} />}
          {teaching.map((r) => <TeacherCard key={r.t.id} t={r.t} kids={r.kids} i={idx++} />)}
          {leaders.length > 0 && <SectionTitle title="Leadership and section heads" />}
          {leaders.map((r) => <TeacherCard key={r.t.id} t={r.t} kids={r.kids} i={idx++} />)}
          
          {others.map((r, n) => (
            <View key={r.t.id} style={{ gap: 12 }}>
              {!mine && (n === 0 || others[n - 1].t.department !== r.t.department) && <SectionTitle title={r.t.department} />}
              <TeacherCard t={r.t} kids={r.kids} i={idx++} />
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

function TeacherCard({ t, kids, i }: { t: Teacher; kids: Student[]; i: number }) {
  const tone = tones[toneOf(t.subject)];
  const teaches = kids.length > 0;
  return (
    <Stagger index={i}>
      <Card style={{ gap: 10, padding: 14, ...(teaches ? { borderWidth: 1.5, borderColor: "#CFE3C6" } : null) }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
            <T v="heading" style={{ color: tone.fg, fontSize: 16, lineHeight: 22 }}>{initials(t.name)}</T>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <T v="heading" numberOfLines={2}>{t.name}</T>
            <T v="small" numberOfLines={2}>{t.degree}</T>
          </View>
        </View>
        {
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            {!t.leadership && <Pill label={t.subject.toUpperCase()} tone={toneOf(t.subject)} />}
            {t.titles.map((x) => (
              <View key={x} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.plumSoft, maxWidth: "100%" }}>
                <Ionicons name={t.leadership ? "star" : "medal"} size={13} color={colors.plum} />
                <T v="caption" style={{ color: colors.plum, fontFamily: fonts.bold, flexShrink: 1 }}>{x}</T>
              </View>
            ))}
            {kids.map((k) => (
              <View key={k.id} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.sageSoft }}>
                <Ionicons name="school" size={13} color={colors.sage} />
                <T v="caption" style={{ color: colors.sage, fontFamily: fonts.bold }}>Teaches {k.name.split(" ")[0]}</T>
              </View>
            ))}
            {t.classTeacherOf && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.goldSoft }}>
                <Ionicons name="ribbon" size={13} color={colors.goldDeep} />
                <T v="caption" style={{ color: colors.goldDeep, fontFamily: fonts.bold }}>Class teacher · {t.classTeacherOf}</T>
              </View>
            )}
          </View>
        }
      </Card>
    </Stagger>
  );
}
