import { useState } from "react";
import { View } from "react-native";
import type { NewStudent } from "../api/types";
import { admissionError, cleanAdmission, cleanName, nameError, ADMISSION_MAX, ADMISSION_MIN, ADMISSION_REQUIRED } from "../lib/validate";
import { play } from "../lib/sound";
import { useStudents } from "../api/hooks";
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
  const existing = useStudents().data ?? [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = {
    name: nameError(name, "child’s full name") ?? (existing.some((c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.grade === grade && c.section === section) ? "This child is already added" : null),
    grade: !grade ? "Pick a class" : null,
    section: !section ? "Pick a section" : null,
    adm: admissionError(adm),
  };
  const valid = !errors.name && !errors.grade && !errors.section && !errors.adm;

  async function submit() {
    setTouched(true);
    if (!valid) return;
    setBusy(true); setError(null);
    try {
      await onSubmit({ name: name.trim(), grade, section, admissionNo: adm.trim() || undefined });
      play("pop");
      setName(""); setGrade(""); setSection(""); setAdm(""); setTouched(false);
    } catch (e) { setError((e as Error).message || "Something went wrong. Try again."); play("error"); }
    finally { setBusy(false); }
  }

  return (
    <View style={{ gap: 18 }}>
      <Field label="Child’s full name" value={name} onChangeText={(t) => setName(cleanName(t))} placeholder="e.g. Aarav Menon" autoCapitalize="words" autoComplete="name" returnKeyType="next" error={touched || name.trim().length >= 2 ? errors.name : null} />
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
      <Field
        label={ADMISSION_REQUIRED ? "Admission number" : "Admission number (optional)"}
        value={adm} onChangeText={(t) => setAdm(cleanAdmission(t))} placeholder="e.g. 4821 or A/102"
        autoCapitalize="characters" autoCorrect={false} maxLength={ADMISSION_MAX}
        error={(touched || adm.length >= ADMISSION_MIN) ? errors.adm : null}
        hint={`${adm.length}/${ADMISSION_MAX} · ${ADMISSION_MIN}–${ADMISSION_MAX} letters, numbers or symbols, no spaces`}
      />
      {error && <T v="small" style={{ color: "#C8573A" }}>{error}</T>}
      <Button label={busy ? "Saving…" : submitLabel} icon="add" onPress={submit} disabled={busy} />
    </View>
  );
}
