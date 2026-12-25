import { useState } from "react";
import { View } from "react-native";
import { usePerformance } from "../../src/api/hooks";
import { colors, fonts, Tone } from "../../src/theme";
import { Card, Chip, Empty, ProgressBar, Screen, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const toneFor = (pct: number): Tone => (pct >= 85 ? "sage" : pct >= 70 ? "gold" : "terracotta");

export default function Performance() {
  const q = usePerformance();
  const { data, isLoading } = q;
  const [term, setTerm] = useState(0);
  const t = data?.terms[Math.min(term, (data?.terms.length ?? 1) - 1)];
  const total = t?.subjects.reduce((a, s) => a + s.marks, 0) ?? 0;
  const max = t?.subjects.reduce((a, s) => a + s.max, 0) ?? 1;
  const pct = Math.round((total / max) * 100);

  return (
    <Screen state={q} title="Performance">
      <StudentSwitcher />
      {isLoading || !data ? <SkeletonList n={3} h={100} /> : (
        <>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Card style={{ flex: 1, gap: 6 }}>
              <T v="label">ATTENDANCE</T>
              <T v="display" style={{ color: colors.sage }}>{data.daysTotal ? `${Math.round(data.attendance * 100)}%` : "-"}</T>
              <ProgressBar value={data.attendance} tone="sage" />
              <T v="small">{data.daysTotal ? `${data.daysPresent} of ${data.daysTotal} days` : "Not marked yet"}</T>
            </Card>
            {t && <Card style={{ flex: 1, gap: 6 }}>
              <T v="label">CLASS RANK</T>
              <T v="display">#{t.rank}</T>
              <T v="small">of {t.classSize} students</T>
              <T v="small" style={{ fontFamily: fonts.bold, color: colors.goldDeep }}>{pct}% overall</T>
            </Card>}
          </View>

          {!t ? <Empty icon="school-outline" title="No marks yet" hint="Marks appear here once teachers enter them." /> : <>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {data.terms.map((x, i) => <Chip key={x.term} label={x.term} active={i === term} onPress={() => setTerm(i)} />)}
          </View>

          <Card style={{ gap: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <T v="label">SUBJECT MARKS</T>
              <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 5 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold }} /><T v="caption">You</T>
                <View style={{ width: 3, height: 12, borderRadius: 2, backgroundColor: colors.ink, marginLeft: 8 }} /><T v="caption">Class avg</T>
              </View>
            </View>
            {t.subjects.map((s) => {
              const p = Math.round((s.marks / s.max) * 100);
              return (
                <View key={s.subject} style={{ gap: 6, paddingBottom: 2 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <T v="heading" style={{ fontSize: 14 }}>{s.subject}</T>
                    <T v="heading" style={{ fontSize: 14 }}>{s.marks}<T v="small">/{s.max}</T></T>
                  </View>
                  <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
                    <View style={{ width: `${p}%`, height: "100%", borderRadius: 5, backgroundColor: p >= s.classAvg / s.max * 100 ? colors.gold : colors.terracotta }} />
                  </View>
                  <View pointerEvents="none" style={{ position: "absolute", left: `${(s.classAvg / s.max) * 100}%`, bottom: -1, width: 3, height: 14, marginLeft: -1.5, borderRadius: 2, backgroundColor: colors.ink }} />
                </View>
              );
            })}
          </Card>
          </>}
        </>
      )}
      {!isLoading && !data && <Empty title="No results yet" />}
    </Screen>
  );
}
