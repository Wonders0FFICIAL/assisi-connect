import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { api } from "../../src/api";
import type { Relation } from "../../src/api/types";
import { cleanName, nameError } from "../../src/lib/validate";
import { useSession } from "../../src/store/session";
import { Button, Card, Chip, Field, Screen, T } from "../../src/ui/primitives";

const RELATIONS: Relation[] = ["Mother", "Father", "Guardian"];

export default function EditProfile() {
  const qc = useQueryClient();
  const { profile, parent } = useSession();
  const [name, setName] = useState(profile.name || parent?.name || "");
  const [relation, setRelation] = useState<Relation | undefined>(profile.relation);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    const e = nameError(name, "your name"); if (e) return setErr(e);
    setBusy(true);
    try { await api.updateProfile({ name: name.trim(), relation }); await qc.invalidateQueries(); router.back(); }
    catch (e) { setErr((e as Error).message || "Couldn’t save. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <Screen title="Edit profile">
      <Card style={{ gap: 18, padding: 18 }}>
        <Field label="Your name" value={name} onChangeText={(t) => { setName(cleanName(t)); setErr(null); }} autoCapitalize="words" error={err} />
        <View style={{ gap: 8 }}>
          <T v="label">YOU ARE THEIR…</T>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {RELATIONS.map((r) => <Chip key={r} label={r} active={relation === r} onPress={() => setRelation(relation === r ? undefined : r)} />)}
          </View>
        </View>
        <Field label="Mobile number" value={parent?.phone ?? ""} editable={false} hint="Your number is verified by OTP and can’t be changed here." style={{ color: "#A39382" }} />
        <Button label={busy ? "Saving…" : "Save changes"} icon="checkmark" onPress={save} disabled={busy} />
      </Card>
    </Screen>
  );
}
