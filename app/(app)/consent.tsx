import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { api } from "../../src/api";
import { useActiveStudent, useConsents } from "../../src/api/hooks";
import { fmt } from "../../src/lib/dates";
import { colors } from "../../src/theme";
import { Button, Card, Empty, Pill, Screen, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

export default function ConsentScreen() {
  const q = useConsents();
  const { student } = useActiveStudent();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const items = q.data ?? [];

  async function answer(id: string, value: "yes" | "no") {
    if (!student || busy) return;
    setBusy(id); setErr(null);
    try { await api.answerConsent(student.id, id, value); } catch (e) { setErr((e as Error).message); }
    finally { await qc.invalidateQueries({ queryKey: ["consents"] }); setBusy(null); }
  }

  return (
    <Screen state={q} title="Consent slips" subtitle={student ? `For ${student.name.split(" ")[0]}` : undefined} skeleton={<SkeletonList n={2} h={150} />}>
      <StudentSwitcher />
      {err ? <T v="small" style={{ color: colors.terracotta }}>{err}</T> : null}
      {items.length === 0 ? <Empty icon="create-outline" title="Nothing to sign" hint="Permission slips for trips and events appear here." /> : items.map((c) => (
        <Card key={c.id} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
            <T v="heading" style={{ flex: 1 }}>{c.title}</T>
            <Pill label={c.answer === "yes" ? "ALLOWED" : c.answer === "no" ? "NOT ALLOWED" : c.open ? "REPLY NEEDED" : "CLOSED"} tone={c.answer === "yes" ? "sage" : c.answer === "no" ? "terracotta" : c.open ? "gold" : "plum"} />
          </View>
          <T v="body" style={{ lineHeight: 21 }}>{c.body}</T>
          <T v="small">{c.eventDate ? `On ${fmt(c.eventDate)} · ` : ""}Reply by {fmt(c.deadline)}</T>
          {c.answer ? <T v="caption" style={{ color: colors.inkSoft }}>Answered by {c.answeredBy}{c.open ? ". You can change it until the reply date." : ""}</T> : null}
          {c.open ? (
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><Button label="I don’t allow" variant="outline" disabled={busy === c.id || c.answer === "no"} onPress={() => answer(c.id, "no")} /></View>
              <View style={{ flex: 1 }}><Button label="I allow" icon="checkmark" disabled={busy === c.id || c.answer === "yes"} onPress={() => answer(c.id, "yes")} /></View>
            </View>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
