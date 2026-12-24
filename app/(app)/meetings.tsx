import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { api } from "../../src/api";
import { useActiveStudent, useMeetings } from "../../src/api/hooks";
import type { MeetingSlot } from "../../src/api/types";
import { fmt } from "../../src/lib/dates";
import { clock12 } from "../../src/lib/schedule";
import { colors } from "../../src/theme";
import { Button, Card, Chip, Empty, IconTile, SectionTitle, Screen, SkeletonList, T } from "../../src/ui/primitives";
import { Field } from "../../src/ui/Field";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

export default function Meetings() {
  const q = useMeetings();
  const { student } = useActiveStudent();
  const qc = useQueryClient();
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const data = q.data;
  const days = [...new Set((data?.open ?? []).map((s) => s.date))];

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setErr(null);
    try { await action(); setPick(null); setNote(""); }
    catch (e) { setErr((e as Error).message); }
    finally { await qc.invalidateQueries({ queryKey: ["meetings"] }); setBusy(false); }
  }
  const time = (s: MeetingSlot) => `${clock12(s.start)} to ${clock12(s.end)}`;

  return (
    <Screen state={q} title="Meetings" subtitle={data?.teacher ? `Class teacher: ${data.teacher}` : undefined} skeleton={<SkeletonList n={3} h={90} />}>
      <StudentSwitcher />
      {err ? <T v="small" style={{ color: colors.terracotta }}>{err}</T> : null}
      {data?.booked ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <IconTile name="calendar" tone="sage" size={44} />
            <View style={{ flex: 1 }}>
              <T v="label">YOUR MEETING</T>
              <T v="heading">{fmt(data.booked.date)}</T>
              <T v="small">{time(data.booked)}</T>
            </View>
          </View>
          {data.booked.note ? <T v="small">“{data.booked.note}”</T> : null}
          <Button label={busy ? "Please wait…" : "Cancel meeting"} variant="outline" disabled={busy} onPress={() => student && run(() => api.cancelMeeting(student.id, data.booked!.id))} />
        </Card>
      ) : days.length === 0 ? (
        <Empty icon="people-outline" title="No meeting times right now" hint="When the class teacher adds times, you can book one here." />
      ) : (
        <>
          {days.map((d) => (
            <View key={d} style={{ gap: 10 }}>
              <SectionTitle title={fmt(d)} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {data!.open.filter((s) => s.date === d).map((s) => <Chip key={s.id} label={clock12(s.start)} active={pick === s.id} onPress={() => { setPick(s.id); setErr(null); }} />)}
              </View>
            </View>
          ))}
          {pick && student ? (
            <Card style={{ gap: 14 }}>
              <Field label="WHAT WOULD YOU LIKE TO DISCUSS? (OPTIONAL)" value={note} onChangeText={(t) => setNote(t.slice(0, 200))} multiline maxLength={200} />
              <Button label={busy ? "Booking…" : "Book this time"} icon="checkmark" disabled={busy} onPress={() => run(() => api.bookMeeting(student.id, pick, note.trim()))} />
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
