import { useState } from "react";
import { View } from "react-native";
import type { NewStudent } from "../api/types";
import { Button, Chip, Field, T } from "./primitives";

export const GRADES = ["LKG", "UKG", ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
export const SECTIONS = ["A", "B", "C", "D", "E", "F"];

/** Shared by onboarding and "Add child". Validates inline; parent decides what happens on submit. */
export function ChildForm({ onSubmit, submitLabel = "Add child", initial }: { onSubmit: (c: NewStudent) => Promise<void>; submitLabel?: string; initial?: Partial<NewStudent> }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [grade, setGrade] = useState(initial?.grade ?? "");
  const [section, setSection] = useState(initial?.section ?? "");
  const [adm, setAdm] = useState(initial?.admissionNo ?? "");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = {
    name: name.trim().length < 2 ? "Enter your child’s full name" : null,
    grade: !grade ? "Pick a class" : null,
    section: !section ? "Pick a section" : null,
  };
  const valid = !errors.name && !errors.grade && !errors.section;

  async function submit() {
    setTouched(true);
    if (!valid) return;
    setBusy(true); setError(null);
    try {
      await onSubmit({ name: name.trim(), grade, section, admissionNo: adm.trim() || undefined });
      setName(""); setGrade(""); setSection(""); setAdm(""); setTouched(false);
    } catch (e) { setError((e as Error).message || "Something went wrong. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <View style={{ gap: 18 }}>
      <Field label="Child’s full name" value={name} onChangeText={setName} placeholder="e.g. Aarav Menon" autoCapitalize="words" autoComplete="name" returnKeyType="next" error={touched ? errors.name : null} />
      <View style={{ gap: 8 }}>
        <T v="label">CLASS</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {GRADES.map((g) => <Chip compact key={g} label={g} active={g === grade} onPress={() => setGrade(g)} />)}
        </View>
        {touched && errors.grade && <T v="small" style={{ color: "#C8573A" }}>{errors.grade}</T>}
      </View>
      <View style={{ gap: 8 }}>
        <T v="label">SECTION</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {SECTIONS.map((x) => <Chip compact key={x} label={x} active={x === section} onPress={() => setSection(x)} />)}
        </View>
        {touched && errors.section && <T v="small" style={{ color: "#C8573A" }}>{errors.section}</T>}
      </View>
      <Field label="Admission number (optional)" value={adm} onChangeText={setAdm} placeholder="Printed on the ID card" autoCapitalize="characters" hint="Helps the school office match your child’s records." />
      {error && <T v="small" style={{ color: "#C8573A" }}>{error}</T>}
      <Button label={busy ? "Saving…" : submitLabel} icon="add" onPress={submit} disabled={busy} />
    </View>
  );
}
