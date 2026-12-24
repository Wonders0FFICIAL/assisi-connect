import { View } from "react-native";
import { useExams } from "../../src/api/hooks";
import { dayName, fmtShort, parse, relative } from "../../src/lib/dates";
import { colors, tones } from "../../src/theme";
import { Card, Empty, Pill, ProgressBar, Screen, SectionTitle, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

export default function Exams() {
  const q = useExams();
  const { data, isLoading } = q;
  return (
    <Screen state={q} title="Exams">
      <StudentSwitcher />
      {isLoading || !data ? <SkeletonList n={3} h={96} /> : (
        <>
          <SectionTitle title="Upcoming" />
          {data.upcoming.length === 0 ? <Empty icon="document-text-outline" title="No exams scheduled" /> : data.upcoming.map((x) => (
            <Card key={x.id} style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                <View style={{ width: 56, height: 62, borderRadius: 16, backgroundColor: tones.terracotta.bg, alignItems: "center", justifyContent: "center" }}>
                  <T v="label" style={{ color: tones.terracotta.fg, fontSize: 9.5 }}>{dayName(x.date).toUpperCase()}</T>
                  <T v="title" style={{ color: tones.terracotta.fg, fontSize: 24, lineHeight: 28 }}>{parse(x.date).getDate()}</T>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="heading">{x.subject}</T>
                  <T v="small">{[x.title, x.time, x.room].filter(Boolean).join(" · ")}</T>
                </View>
                <Pill label={relative(x.date).toUpperCase()} tone="terracotta" />
              </View>
              {!!x.syllabus && <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 10 }}>
                <T v="label" style={{ fontSize: 9.5 }}>SYLLABUS</T>
                <T v="small" style={{ color: colors.ink }}>{x.syllabus}</T>
              </View>}
            </Card>
          ))}
          <SectionTitle title="Results" />
          {data.results.length === 0 && <Empty icon="ribbon-outline" title="No results yet" hint="Results appear here once teachers enter marks." />}
          {data.results.map((r) => (
            <Card key={r.id} style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View><T v="heading">{r.title}</T><T v="small">{fmtShort(r.date)}</T></View>
                <View style={{ alignItems: "flex-end" }}><T v="title" style={{ fontSize: 22 }}>{r.percent}%</T><Pill label={`GRADE ${r.grade}`} tone={r.percent >= 85 ? "sage" : "gold"} /></View>
              </View>
              <ProgressBar value={r.percent / 100} tone={r.percent >= 85 ? "sage" : "gold"} />
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
