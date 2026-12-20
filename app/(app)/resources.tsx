import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useResources, useStudents } from "../../src/api/hooks";
import type { Resource } from "../../src/api/types";
import { sortSubjects } from "../../src/lib/faculty";
import { openUrl } from "../../src/lib/open";
import { colors, fonts, radius, Tone } from "../../src/theme";
import { Card, Chip, Empty, IconName, IconTile, Pill, Screen, SectionTitle, SkeletonList, T } from "../../src/ui/primitives";

const KIND: Record<Resource["kind"], { icon: IconName; tone: Tone; label: string; action: string }> = {
  pdf: { icon: "document-text-outline", tone: "terracotta", label: "PDFs", action: "Open" },
  doc: { icon: "document-outline", tone: "sky", label: "Documents", action: "Open" },
  link: { icon: "link-outline", tone: "sage", label: "Links", action: "Visit" },
  video: { icon: "play-circle-outline", tone: "plum", label: "Videos", action: "Watch" },
};
const KINDS = ["all", "pdf", "doc", "link", "video"] as const;

export default function Resources() {
  const q = useResources();
  const kids = useStudents().data ?? [];
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [subject, setSubject] = useState("All");
  const [text, setText] = useState("");

  // Only material meant for the classes your children are in (or the whole school).
  const mine = useMemo(() => {
    const grades = new Set(kids.map((k) => String(k.grade)));
    return (q.data ?? []).filter((r) => !r.grades || r.grades.length === 0 || r.grades.some((g) => grades.has(g)));
  }, [q.data, kids]);
  const subjects = useMemo(() => ["All", ...sortSubjects(Array.from(new Set(mine.map((r) => r.subject))))], [mine]);
  const needle = text.trim().toLowerCase();
  const items = mine.filter((r) => (kind === "all" || r.kind === kind) && (subject === "All" || r.subject === subject) && (!needle || `${r.title} ${r.subject}`.toLowerCase().includes(needle)));
  const groups = sortSubjects(Array.from(new Set(items.map((r) => r.subject)))).map((s) => ({ subject: s, rows: items.filter((r) => r.subject === s) }));
  const names = kids.length > 1 ? "your children" : kids[0]?.name.split(" ")[0] ?? "your child";

  return (
    <Screen state={q} title="Resources" subtitle={q.data ? `${mine.length} for ${names}` : undefined} skeleton={<SkeletonList n={4} h={72} />}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line }}>
        <Ionicons name="search" size={18} color={colors.inkFaint} />
        <TextInput value={text} onChangeText={setText} placeholder="Search worksheets, syllabus, links" placeholderTextColor={colors.inkFaint} accessibilityLabel="Search resources" style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink, outlineStyle: "none" } as object} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }}>
        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20 }}>
          {KINDS.map((k) => <Chip key={k} label={k === "all" ? "Everything" : KIND[k].label} active={kind === k} onPress={() => setKind(k)} />)}
        </View>
      </ScrollView>
      {subjects.length > 2 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }}>
          <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20 }}>
            {subjects.map((s) => <Chip key={s} label={s === "All" ? "All subjects" : s} active={s === subject} onPress={() => setSubject(s)} />)}
          </View>
        </ScrollView>
      )}

      {items.length === 0 ? <Empty icon="library-outline" title="Nothing here yet" hint={mine.length ? "Try another subject or search." : `The school will add study material for ${names} here.`} /> : groups.map((g) => (
        <View key={g.subject} style={{ gap: 10 }}>
          <SectionTitle title={`${g.subject} · ${g.rows.length}`} />
          {g.rows.map((r) => (
            <Card key={r.id} onPress={() => openUrl(r.url)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
              <IconTile name={KIND[r.kind].icon} tone={KIND[r.kind].tone} size={46} />
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <T v="heading" numberOfLines={2} style={{ fontSize: 14.5 }}>{r.title}</T>
                <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                  <Pill label={r.grades && r.grades.length ? `CLASS ${r.grades.join(", ")}` : "WHOLE SCHOOL"} tone={r.grades && r.grades.length ? "sky" : "sage"} />
                  <T v="small">{KIND[r.kind].action}{r.size ? ` · ${r.size}` : ""}</T>
                </View>
              </View>
              <Ionicons name={r.kind === "link" || r.kind === "video" ? "open-outline" : "download-outline"} size={18} color={colors.inkFaint} />
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}
