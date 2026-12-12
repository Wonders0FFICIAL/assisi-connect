import { useState } from "react";
import { View } from "react-native";
import { usePerformance } from "../../src/api/hooks";
import { colors, fonts, Tone } from "../../src/theme";
import { Card, Chip, Empty, ProgressBar, Screen, Skeleton, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const toneFor = (pct: number): Tone => (pct >= 85 ? "sage" : pct >= 70 ? "gold" : "terracotta");

export default function Performance() {
  const { data, isLoading } = usePerformance();
  const [term, setTerm] = useState(0);
  const t = data?.terms[Math.min(term, (data?.terms.length ?? 1) - 1)];
  const total = t?.subjects.reduce((a, s) => a + s.marks, 0) ?? 0;
  const max = t?.subjects.reduce((a, s) => a + s.max, 0) ?? 1;
  const pct = Math.round((total / max) * 100);

  return (
    <Screen title="Performance">
      <StudentSwitcher />
      {isLoading || !data || !t ? <Skeleton h={220} /> : (
        <>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Card style={{ flex: 1, gap: 6 }}>
              <T v="label">ATTENDANCE</T>
              <T v="display" style={{ color: colors.sage }}>{Math.round(data.attendance * 100)}%</T>
              <ProgressBar value={data.attendance} tone="sage" />
              <T v="small">{data.daysPresent} of {data.daysTotal} days</T>
            </Card>
            <Card style={{ flex: 1, gap: 6 }}>
              <T v="label">CLASS RANK</T>
              <T v="display">#{t.rank}</T>
              <T v="small">of {t.classSize} students</T>
              <T v="small" style={{ fontFamily: fonts.bold, color: colors.goldDeep }}>{pct}% overall</T>
            </Card>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {data.terms.map((x, i) => <Chip key={x.term} label={x.term} active={i === term} onPress={() => setTerm(i)} />)}
          </View>

          <Card style={{ gap: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <T v="label">SUBJECT MARKS</T>
              <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 5 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold }} /><T v="caption">You</T>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line, marginLeft: 8 }} /><T v="caption">Class avg</T>
              </View>
            </View>
            {t.subjects.map((s) => {
              const p = Math.round((s.marks / s.max) * 100);
              return (
                <View key={s.subject} style={{ gap: 6 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <T v="heading" style={{ fontSize: 14 }}>{s.subject}</T>
                    <T v="heading" style={{ fontSize: 14 }}>{s.marks}<T v="small">/{s.max}</T></T>
                  </View>
                  <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
                    <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(s.classAvg / s.max) * 100}%`, backgroundColor: colors.line }} />
                    <View style={{ width: `${p}%`, height: "100%", borderRadius: 5, backgroundColor: colors.gold, opacity: 0.95 }} />
                  </View>
                </View>
              );
            })}
          </Card>
        </>
      )}
      {!isLoading && !data && <Empty title="No results yet" />}
    </Screen>
  );
}
