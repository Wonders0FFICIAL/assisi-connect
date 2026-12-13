import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { api } from "../../src/api";
import { useActiveStudent, useLeaves } from "../../src/api/hooks";
import type { LeaveReason, LeaveRequest } from "../../src/api/types";
import { addDays, dayName, fmt, fmtShort, parse, today } from "../../src/lib/dates";
import { play } from "../../src/lib/sound";
import { colors, fonts, radius, Tone } from "../../src/theme";
import { Button, Card, Chip, Empty, FadeIn, IconTile, Pill, PopIn, Screen, SectionTitle, SkeletonList, Stagger, T, Tap } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const REASONS: LeaveReason[] = ["Fever / illness", "Medical appointment", "Family function", "Travel", "Other"];
const STATUS: Record<LeaveRequest["status"], { tone: Tone; label: string }> = {
  pending: { tone: "gold", label: "PENDING" }, approved: { tone: "sage", label: "APPROVED" }, declined: { tone: "terracotta", label: "DECLINED" },
};
const NOTE_MAX = 200;
const days = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000) + 1;
const range = (l: { from: string; to: string }) => (l.from === l.to ? fmt(l.from) : `${fmtShort(l.from)} – ${fmt(l.to)}`);

export default function Leave() {
  const q = useLeaves();
  const { student } = useActiveStudent();
  const [composing, setComposing] = useState(false);
  const [sent, setSent] = useState(false);
  const items = q.data ?? [];
  const pending = items.filter((l) => l.status === "pending").length;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen state={q} title="Leave" subtitle={student ? `Apply for ${student.name.split(" ")[0]}` : undefined} skeleton={<SkeletonList n={3} h={92} />}>
        <StudentSwitcher />
        {sent && (
          <FadeIn>
            <Card tone="alt" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <PopIn><IconTile name="checkmark-circle" tone="sage" size={44} /></PopIn>
              <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Request sent</T><T v="small">The class teacher will review it. You’ll see the status here.</T></View>
            </Card>
          </FadeIn>
        )}
        {composing && student ? (
          <LeaveForm studentId={student.id} items={items} onCancel={() => setComposing(false)} onDone={() => { setComposing(false); setSent(true); play("success"); }} />
        ) : (
          <Button label="New leave request" icon="add" onPress={() => { setSent(false); setComposing(true); }} disabled={!student} />
        )}
        <SectionTitle title={`Your requests${pending ? ` · ${pending} pending` : ""}`} />
        {items.length === 0 ? <Empty icon="calendar-clear-outline" title="No leave requests yet" hint="Planning a day off? Send a request and the class teacher will review it." /> :
          items.map((l, i) => (
            <Stagger key={l.id} index={i}>
              <Card style={{ gap: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <IconTile name={l.status === "approved" ? "checkmark-done" : l.status === "declined" ? "close" : "time-outline"} tone={STATUS[l.status].tone} size={44} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T v="heading" style={{ fontSize: 14.5 }} numberOfLines={1}>{l.reason}</T>
                    <T v="small">{range(l)} · {days(l.from, l.to)} day{days(l.from, l.to) > 1 ? "s" : ""}</T>
                  </View>
                  <Pill label={STATUS[l.status].label} tone={STATUS[l.status].tone} />
                </View>
                {l.note ? <T v="small" style={{ fontSize: 13.5 }}>“{l.note}”</T> : null}
                <T v="caption" style={{ color: colors.inkFaint }}>Sent {fmtShort(l.createdAt)}{l.reviewedBy ? ` · Reviewed by ${l.reviewedBy}` : ""}</T>
              </Card>
            </Stagger>
          ))}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function DayStrip({ label, from, value, onChange, count = 21 }: { label: string; from: string; value: string; onChange: (d: string) => void; count?: number }) {
  const list = useMemo(() => Array.from({ length: count }, (_, i) => addDays(i, parse(from))), [from, count]);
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

function LeaveForm({ studentId, items, onCancel, onDone }: { studentId: string; items: LeaveRequest[]; onCancel: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [reason, setReason] = useState<LeaveReason | null>(null);
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const overlap = items.some((l) => l.status !== "declined" && !(to < l.from || from > l.to));
  const errors = {
    reason: !reason ? "Pick a reason" : null,
    note: reason === "Other" && note.trim().length < 5 ? "Add a short note so the teacher knows why" : null,
    dates: overlap ? "You already have a leave request for these dates" : null,
  };
  const valid = !errors.reason && !errors.note && !errors.dates;
  const n = days(from, to);

  async function submit() {
    setTouched(true);
    if (!valid || busy) return;
    setBusy(true); setErr(null);
    try {
      await api.applyLeave(studentId, { from, to, reason: reason!, note: note.trim() || undefined });
      await qc.invalidateQueries({ queryKey: ["leaves"] });
      onDone();
    } catch (e) { setErr((e as Error).message || "Couldn’t send the request. Try again."); play("error"); }
    finally { setBusy(false); }
  }

  return (
    <FadeIn>
      <Card style={{ gap: 18, padding: 18 }}>
        <DayStrip label="FROM" from={today()} value={from} onChange={(d) => { setFrom(d); if (to < d) setTo(d); }} />
        <DayStrip label="TO" from={from} value={to} onChange={setTo} count={14} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="calendar-outline" size={16} color={colors.goldDeep} />
          <T v="small" style={{ color: colors.goldDeep, fontFamily: fonts.bold, flex: 1 }}>{range({ from, to })} · {n} day{n > 1 ? "s" : ""}</T>
        </View>
        {touched && errors.dates && <T v="small" style={{ color: colors.terracotta }}>{errors.dates}</T>}
        <View style={{ gap: 8 }}>
          <T v="label">REASON</T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{REASONS.map((r) => <Chip key={r} label={r} active={r === reason} onPress={() => setReason(r)} />)}</View>
          {touched && errors.reason && <T v="small" style={{ color: colors.terracotta }}>{errors.reason}</T>}
        </View>
        <View style={{ gap: 6 }}>
          <T v="label">NOTE{reason === "Other" ? "" : " (OPTIONAL)"}</T>
          <TextInput value={note} onChangeText={(t) => setNote(t.slice(0, NOTE_MAX))} multiline placeholder="Anything the teacher should know…" placeholderTextColor={colors.inkFaint} accessibilityLabel="Leave note" maxLength={NOTE_MAX}
            style={{ minHeight: 90, textAlignVertical: "top", padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: touched && errors.note ? colors.terracotta : colors.line, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink, outlineStyle: "none" } as object} />
          <T v="caption" style={{ textAlign: "right", color: colors.inkFaint }}>{note.length}/{NOTE_MAX}</T>
          {touched && errors.note && <T v="small" style={{ color: colors.terracotta }}>{errors.note}</T>}
        </View>
        {err && <T v="small" style={{ color: colors.terracotta }}>{err}</T>}
        <Button label={busy ? "Sending…" : "Send request"} icon="paper-plane-outline" onPress={submit} disabled={busy} />
        <Tap onPress={onCancel} disabled={busy}><T v="small" style={{ textAlign: "center", color: colors.goldDeep, fontFamily: fonts.bold }}>Cancel</T></Tap>
      </Card>
    </FadeIn>
  );
}
