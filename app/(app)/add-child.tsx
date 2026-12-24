import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { api } from "../../src/api";
import { admissionError, cleanAdmission } from "../../src/lib/validate";
import { useSession } from "../../src/store/session";
import { Button, Card, Field, Screen, T } from "../../src/ui/primitives";
import { formatPhone } from "../../src/lib/phone";

/** Link a child by admission number. The school only links children registered to the signed-in mobile number. */
export default function AddChild() {
  const qc = useQueryClient();
  const select = useSession((s) => s.selectStudent);
  const phone = useSession((s) => s.parent?.phone);
  const [adm, setAdm] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const formatErr = admissionError(adm);

  async function submit() {
    setTouched(true);
    if (formatErr || busy) return;
    setBusy(true); setErr(null);
    try {
      const added = await api.linkStudent(adm);
      await qc.invalidateQueries();
      select(added.id);
      router.back();
    } catch (e) { setErr((e as Error).message || "Couldn’t link this child. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Screen title="Add a child" subtitle="Link a child to your account">
        <Card style={{ padding: 18, gap: 16 }}>
          <T v="small" style={{ fontSize: 13.5, lineHeight: 20 }}>Enter your child’s admission number. It must be linked to {phone ? formatPhone(phone) : "your mobile number"} in the school’s records.</T>
          <Field label="Admission number" value={adm} onChangeText={(t) => { setAdm(cleanAdmission(t)); setErr(null); }} placeholder="e.g. 7089 or 7089P" autoCapitalize="characters" autoCorrect={false} maxLength={5} onSubmitEditing={submit} returnKeyType="done"
            error={err ?? (touched ? formatErr : null)} />
          <Button label={busy ? "Checking…" : "Link child"} icon="add" onPress={submit} disabled={busy} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}
