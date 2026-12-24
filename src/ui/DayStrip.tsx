import { useMemo } from "react";
import { ScrollView, View } from "react-native";
import { addDays, dayName, fmt, fmtShort, parse } from "../lib/dates";
import { colors, radius } from "../theme";
import { T, Tap } from "./primitives";

const isWeekend = (d: string) => { const n = parse(d).getDay(); return n === 0 || n === 6; };

/** A sideways strip of days to pick from. */
export function DayStrip({ label, from, value, onChange, count = 21, schoolDays }: { label: string; from: string; value: string; onChange: (d: string) => void; count?: number; schoolDays?: boolean }) {
  const list = useMemo(() => Array.from({ length: count }, (_, i) => addDays(i, parse(from))).filter((d) => !schoolDays || !isWeekend(d)), [from, count, schoolDays]);
  return (
    <View style={{ gap: 8 }}>
      <T v="label">{label}</T>
      {/* vertical padding leaves room for the selected chip's shadow */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingRight: 8 }}>
        {list.map((d) => {
          const on = d === value;
          return (
            <Tap key={d} haptic onPress={() => onChange(d)} accessibilityState={{ selected: on }} accessibilityLabel={fmt(d)} style={{ width: 56, height: 68, borderRadius: radius.md, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? colors.ink : colors.surface, borderWidth: 1.5, borderColor: on ? colors.ink : colors.line }}>
              <T v="caption" style={{ color: on ? "rgba(255,255,255,0.75)" : dayName(d) === "Sun" ? colors.terracotta : colors.inkSoft, fontSize: 11 }}>{dayName(d)}</T>
              <T v="heading" style={{ color: on ? colors.white : colors.ink, fontSize: 19 }}>{parse(d).getDate()}</T>
              <T v="caption" style={{ color: on ? "rgba(255,255,255,0.75)" : colors.inkFaint, fontSize: 10 }}>{fmtShort(d).split(" ")[1]}</T>
            </Tap>
          );
        })}
      </ScrollView>
    </View>
  );
}
