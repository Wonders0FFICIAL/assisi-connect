import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { api } from "../../src/api";
import { useActiveStudent, useGatePasses } from "../../src/api/hooks";
import type { GatePass } from "../../src/api/types";
import { addDays, fmt, parse, today } from "../../src/lib/dates";
import { clock12 } from "../../src/lib/schedule";
import { colors, Tone } from "../../src/theme";
import { Button, Card, Chip, Empty, Pill, Screen, SectionTitle, SkeletonList, T, Tap } from "../../src/ui/primitives";
import { DayStrip } from "../../src/ui/DayStrip";
import { Field } from "../../src/ui/Field";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const STATUS: Record<GatePass["status"], { tone: Tone; label: string }> = {
  pending: { tone: "gold", label: "PENDING" }, approved: { tone: "sage", label: "APPROVED" }, declined: { tone: "terracotta", label: "DECLINED" },
  cancelled: { tone: "plum", label: "CANCELLED" }, collected: { tone: "sky", label: "COLLECTED" },
};
const TIMES = ["09:00", "10:00", "11:00", "12:00", "12:30", "13:00", "14:00", "14:30"];
/** Today, or the next Monday when it is a weekend. */
const firstSchoolDay = () => { const d = parse(today()).getDay(); return addDays(d === 6 ? 2 : d === 0 ? 1 : 0, parse(today())); };
const WHO = ["Mother", "Father", "Grandparent", "Relative", "Driver"];

export default function GatePassScreen() {
  const q = useGatePasses();
  const { student } = useActiveStudent();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const items = q.data ?? [];

  async function cancel(id: string) {
    if (!student || busy) return;
    setBusy(true); setErr(null);
    try { await api.cancelGatePass(student.id, id); } catch (e) { setErr((e as Error).message); }
    finally { await qc.invalidateQueries({ queryKey: ["gatepasses"] }); setBusy(false); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen state={q} title="Gate pass" subtitle="Ask to collect your child early" skeleton={<SkeletonList n={2} h={110} />}>
        <StudentSwitcher />
        {open && student ? <Form studentId={student.id} onClose={() => setOpen(false)} /> : <Button label="Request early pickup" icon="add" disabled={!student} onPress={() => setOpen(true)} />}
        {err ? <T v="small" style={{ color: colors.terracotta }}>{err}</T> : null}
        <SectionTitle title="Your passes" />
        {items.length === 0 ? <Empty icon="exit-outline" title="No gate passes yet" hint="The class teacher approves each request. You then get a code to show at the gate." /> : items.map((p) => (
          <Card key={p.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T v="heading">{fmt(p.date)} · {clock12(p.time)}</T>
                <T v="small">{p.pickupBy} ({p.relation})</T>
                <T v="small">{p.reason}</T>
              </View>
              <Pill label={STATUS[p.status].label} tone={STATUS[p.status].tone} />
            </View>
            {p.status === "approved" && p.code && p.date >= today() ? (
              <View style={{ alignItems: "center", padding: 16, borderRadius: 16, backgroundColor: colors.goldSoft, gap: 4 }}>
                <T v="label">SHOW THIS CODE AT THE GATE</T>
                <T v="title" style={{ fontSize: 36, lineHeight: 44, letterSpacing: 6 }}>{p.code}</T>
              </View>
            ) : null}
            {(p.status === "pending" || p.status === "approved") && p.date >= today() ? (
              <Tap onPress={() => cancel(p.id)} disabled={busy}><T v="small" style={{ textAlign: "center", color: colors.terracotta }}>Cancel this pass</T></Tap>
            ) : null}
          </Card>
        ))}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Form({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [date, setDate] = useState(firstSchoolDay);
  const [time, setTime] = useState<string | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const errors = { time: time ? null : "Pick a time", who: who ? null : "Pick who is coming", name: name.trim().length >= 3 ? null : "Enter their name", reason: reason.trim().length >= 3 ? null : "Give a short reason" };

  async function submit() {
    setTouched(true);
    if (Object.values(errors).some(Boolean) || busy) return;
    setBusy(true); setErr(null);
    try {
      await api.requestGatePass(studentId, { date, time: time!, pickupBy: name.trim(), relation: who!, reason: reason.trim() });
      await qc.invalidateQueries({ queryKey: ["gatepasses"] });
      onClose();
    } catch (e) { setErr((e as Error).message || "Couldn’t send the request. Try again."); }
    finally { setBusy(false); }
  }
  const chips = (list: string[], value: string | null, set: (v: string) => void, label: (v: string) => string = (v) => v) =>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{list.map((v) => <Chip key={v} label={label(v)} active={v === value} onPress={() => set(v)} />)}</View>;
  const bad = (msg: string | null) => (touched && msg ? <T v="small" style={{ color: colors.terracotta }}>{msg}</T> : null);

  return (
    <Card style={{ gap: 18, padding: 18 }}>
      <DayStrip label="DAY" from={today()} value={date} onChange={setDate} count={14} schoolDays />
      <View style={{ gap: 8 }}><T v="label">TIME</T>{chips(TIMES, time, setTime, clock12)}{bad(errors.time)}</View>
      <View style={{ gap: 8 }}><T v="label">WHO IS COMING?</T>{chips(WHO, who, setWho)}{bad(errors.who)}</View>
      <Field label="THEIR NAME" value={name} onChangeText={setName} maxLength={60} error={touched ? errors.name : null} />
      <Field label="REASON" value={reason} onChangeText={setReason} maxLength={200} multiline error={touched ? errors.reason : null} />
      {err ? <T v="small" style={{ color: colors.terracotta }}>{err}</T> : null}
      <Button label={busy ? "Sending…" : "Send request"} icon="paper-plane-outline" onPress={submit} disabled={busy} />
      <Tap onPress={onClose} disabled={busy}><T v="small" style={{ textAlign: "center", color: colors.goldDeep }}>Cancel</T></Tap>
    </Card>
  );
}
