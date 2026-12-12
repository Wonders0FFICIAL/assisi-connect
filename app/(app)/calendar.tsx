import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { useEvents } from "../../src/api/hooks";
import type { CalendarEvent, EventType } from "../../src/api/types";
import { dayName, fmtShort, iso, monthName, parse, today } from "../../src/lib/dates";
import { colors, fonts, radius, Tone, tones } from "../../src/theme";
import { Card, Empty, Pill, Screen, T, Tap } from "../../src/ui/primitives";

const TONE: Record<EventType, Tone> = { holiday: "sage", exam: "terracotta", event: "gold", ptm: "plum" };
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

function covers(e: CalendarEvent, day: string) {
  return day >= e.date && day <= (e.endDate ?? e.date);
}

export default function CalendarScreen() {
  const q = useEvents();
  const events = q.data ?? [];
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState(today());

  const cells = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
    return [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => iso(new Date(cursor.y, cursor.m, i + 1)))] as (string | null)[];
  }, [cursor]);

  const shift = (n: number) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const dayEvents = events.filter((e) => covers(e, sel));
  const monthPrefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}`;
  const monthEvents = events.filter((e) => e.date.startsWith(monthPrefix)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Screen state={q} title="Calendar">
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <Tap onPress={() => shift(-1)} accessibilityLabel="Previous month" hitSlop={10}><Ionicons name="chevron-back" size={22} color={colors.ink} /></Tap>
          <T v="title" style={{ fontSize: 20 }}>{monthName(cursor.m)} {cursor.y}</T>
          <Tap onPress={() => shift(1)} accessibilityLabel="Next month" hitSlop={10}><Ionicons name="chevron-forward" size={22} color={colors.ink} /></Tap>
        </View>
        <View style={{ flexDirection: "row" }}>
          {WEEK.map((w, i) => <View key={i} style={{ width: `${100 / 7}%`, alignItems: "center", paddingBottom: 6 }}><T v="label" style={{ fontSize: 10 }}>{w}</T></View>)}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const on = d === sel;
            const isToday = d === today();
            const evs = events.filter((e) => covers(e, d));
            return (
              <Tap key={i} onPress={() => setSel(d)} haptic={false} accessibilityLabel={`${fmtShort(d)}${evs.length ? `, ${evs.length} events` : ""}`} style={{ width: `${100 / 7}%`, height: 46, alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.ink : "transparent", borderWidth: isToday && !on ? 1.5 : 0, borderColor: colors.gold }}>
                  <T v="body" style={{ fontFamily: on || isToday ? fonts.extrabold : fonts.semibold, color: on ? colors.white : colors.ink, fontSize: 14 }}>{parse(d).getDate()}</T>
                </View>
                <View style={{ flexDirection: "row", gap: 2, position: "absolute", bottom: 1 }}>
                  {evs.slice(0, 3).map((e) => <View key={e.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: tones[TONE[e.type]].fg }} />)}
                </View>
              </Tap>
            );
          })}
        </View>
      </Card>

      <T v="label">{dayName(sel).toUpperCase()}, {fmtShort(sel).toUpperCase()}</T>
      {dayEvents.length === 0 ? <Card tone="alt"><T v="small">No events on this day.</T></Card> : dayEvents.map((e) => <EventRow key={e.id} e={e} />)}

      <T v="label" style={{ marginTop: 6 }}>THIS MONTH</T>
      {monthEvents.length === 0 ? <Empty icon="calendar-outline" title="Quiet month" /> : monthEvents.map((e) => <EventRow key={e.id} e={e} onPress={() => setSel(e.date)} />)}
    </Screen>
  );
}

function EventRow({ e, onPress }: { e: CalendarEvent; onPress?: () => void }) {
  const t = TONE[e.type];
  return (
    <Card onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderLeftWidth: 4, borderLeftColor: tones[t].fg, borderRadius: radius.md }}>
      <View style={{ flex: 1, gap: 3 }}>
        <T v="heading" style={{ fontSize: 14.5 }}>{e.title}</T>
        <T v="small">{fmtShort(e.date)}{e.endDate ? ` – ${fmtShort(e.endDate)}` : ""}{e.note ? ` · ${e.note}` : ""}</T>
      </View>
      <Pill label={e.type.toUpperCase()} tone={t} />
    </Card>
  );
}
