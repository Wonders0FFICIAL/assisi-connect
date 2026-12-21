import { useState } from "react";
import { View } from "react-native";
import { useTimetable } from "../../src/api/hooks";
import { clock12, DAY_NAMES } from "../../src/lib/schedule";
import { colors } from "../../src/theme";
import { Card, Chip, Empty, Pill, Screen, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const todayIndex = () => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d : 1; };

export default function TimetablePage() {
  const q = useTimetable();
  const { data, isLoading } = q;
  const [day, setDay] = useState(todayIndex());
  const d = data?.days.find((x) => x.day === day);
  const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const live = (start: string, end: string) => day === todayIndex() && new Date().getDay() === day && hhmm >= start && hhmm < end;
  return (
    <Screen state={q} title="Timetable">
      <StudentSwitcher />
      {isLoading ? <SkeletonList n={6} h={64} /> : !data ? null : (
        <>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={DAY_NAMES[n].slice(0, 3)} active={day === n} onPress={() => setDay(n)} />)}
          </View>
          {!data.entered ? <Empty icon="grid-outline" title="Timetable not added yet" hint={`The school office has not entered the timetable for class ${data.classKey} yet.`} /> : (
            <>
              <T v="small">Class {data.classKey} · {DAY_NAMES[day]} · school ends {clock12(data.ends)}</T>
              {d?.periods.map((p) => {
                const br = data.breaks.find((b) => b.after === p.period - 1);
                const special = p.period === 10;
                return (
                  <View key={p.period} style={{ gap: 8 }}>
                    {br ? <T v="caption" style={{ textAlign: "center", color: colors.inkSoft }}>{br.label}, {clock12(br.from)} to {clock12(br.to)}</T> : null}
                    <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, borderColor: live(p.start, p.end) ? colors.gold : undefined, borderWidth: live(p.start, p.end) ? 2 : undefined }}>
                      <View style={{ width: 64 }}>
                        <T v="label" style={{ fontSize: 9.5 }}>{special ? "SPECIAL" : "PERIOD " + p.period}</T>
                        <T v="caption">{clock12(p.start)}</T>
                      </View>
                      <View style={{ flex: 1 }}>
                        {p.entries.length ? p.entries.map((e, i) => (
                          <View key={i}><T v="heading" style={{ fontSize: 14.5 }}>{e.subject}</T>{e.teacher ? <T v="small">{e.teacher}</T> : null}</View>
                        )) : <T v="small">Free</T>}
                      </View>
                      {live(p.start, p.end) ? <Pill label="NOW" tone="gold" dot /> : null}
                    </Card>
                  </View>
                );
              })}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
