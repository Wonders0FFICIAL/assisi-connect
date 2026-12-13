import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { useStudents, useTeachers } from "../../src/api/hooks";
import type { Student, Teacher } from "../../src/api/types";
import { colors, fonts, radius, tones, type Tone } from "../../src/theme";
import { Card, Chip, Empty, Pill, Screen, SectionTitle, SkeletonList, Stagger, T } from "../../src/ui/primitives";

const SUBJECT_TONE: Record<string, Tone> = { English: "terracotta", Mathematics: "sky", Science: "sage", Physics: "sage", Chemistry: "sage", Biology: "sage", "Social Science": "gold", Economics: "gold", Malayalam: "plum", Hindi: "rose", "Computer Science": "sky", "Environmental Science": "sage" };
const toneOf = (subject: string): Tone => SUBJECT_TONE[subject] ?? "gold";
const initials = (n: string) => n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(" ").map((x) => x[0]).slice(0, 2).join("");
const classOf = (s: Student) => `${s.grade}-${s.section}`;

export default function Teachers() {
  const tq = useTeachers();
  const kids = useStudents().data ?? [];
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (tq.data ?? [])
      .map((t) => ({ t, kids: kids.filter((k) => t.classes.includes(classOf(k))) }))
      .filter((r) => (!mine || r.kids.length > 0) && (!needle || `${r.t.name} ${r.t.subject}`.toLowerCase().includes(needle)));
  }, [tq.data, kids, q, mine]);
  const teaching = rows.filter((r) => r.kids.length > 0);
  const others = rows.filter((r) => r.kids.length === 0);
  let idx = 0;
  const names = kids.map((k) => k.name.split(" ")[0]).join(" & ");

  return (
    <Screen state={tq} title="Teachers" subtitle={tq.data ? `${tq.data.length} teachers at Assisi` : undefined} skeleton={<SkeletonList n={5} h={84} />}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line }}>
        <Ionicons name="search" size={18} color={colors.inkFaint} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search by name or subject" placeholderTextColor={colors.inkFaint} accessibilityLabel="Search teachers" style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink, outlineStyle: "none" } as object} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label="All teachers" active={!mine} onPress={() => setMine(false)} />
        <Chip label={kids.length > 1 ? "My children’s" : "My child’s"} active={mine} onPress={() => setMine(true)} />
      </View>
      {kids.length > 0 && !mine && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="school" size={15} color={colors.sage} />
          <T v="small" style={{ flex: 1 }}>The green tag shows who teaches {names}.</T>
        </View>
      )}

      {rows.length === 0 ? <Empty icon="people-outline" title="No teachers found" hint="Try a different name or subject." /> : (
        <>
          {teaching.length > 0 && <SectionTitle title={`Teaching ${names || "your child"}`} />}
          {teaching.map((r) => <TeacherCard key={r.t.id} t={r.t} kids={r.kids} i={idx++} />)}
          {others.length > 0 && !mine && <SectionTitle title={teaching.length ? "Other teachers" : "All teachers"} />}
          {others.map((r) => <TeacherCard key={r.t.id} t={r.t} kids={r.kids} i={idx++} />)}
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
            <T v="heading" numberOfLines={1}>{t.name}</T>
            <T v="small" numberOfLines={1}>{t.degree}</T>
          </View>
          <Pill label={t.subject.toUpperCase()} tone={toneOf(t.subject)} />
        </View>
        {(teaches || t.classTeacherOf) && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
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
        )}
      </Card>
    </Stagger>
  );
}
