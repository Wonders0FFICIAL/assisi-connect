import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../src/api";
import { useStudents } from "../src/api/hooks";
import type { Relation } from "../src/api/types";
import { Logo } from "../src/art/Logo";
import { play } from "../src/lib/sound";
import { cleanName, nameError } from "../src/lib/validate";
import { useSession } from "../src/store/session";
import { colors, radius, space } from "../src/theme";
import { ChildForm } from "../src/ui/ChildForm";
import { Button, Card, Chip, FadeIn, Field, IconTile, Skeleton, T, Tap } from "../src/ui/primitives";

const RELATIONS: Relation[] = ["Mother", "Father", "Guardian"];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { profile, notificationsOn, setNotificationsOn, completeOnboarding, parent } = useSession();
  const [step, setStep] = useState(profile.name ? 1 : 0);
  const [name, setName] = useState(profile.name);
  const [relation, setRelation] = useState<Relation | undefined>(profile.relation);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { data: children = [], isLoading: loadingKids } = useStudents();
  // Until the user taps "Add another child", the form shows only while there are no children yet.
  const [addingOverride, setAdding] = useState<boolean | null>(null);
  const adding = addingOverride ?? children.length === 0;

  async function saveName() {
    const e = nameError(name, "your name"); if (e) return setNameErr(e);
    setSaving(true);
    try { await api.updateProfile({ name: name.trim(), relation }); await qc.invalidateQueries(); setStep(1); }
    catch (e) { setNameErr((e as Error).message || "Couldn’t save. Try again."); }
    finally { setSaving(false); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 28, paddingHorizontal: space.xxl, gap: 22, flexGrow: 1 }}>
        {/* progress */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {step > 0 ? (
            <Tap onPress={() => setStep(step - 1)} accessibilityLabel="Back" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="chevron-back" size={22} color={colors.ink} />
            </Tap>
          ) : <View style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}><Logo size={30} /></View>}
          <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
            {[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? colors.gold : colors.line }} />)}
          </View>
          <T v="caption">{step + 1}/3</T>
        </View>

        {step === 0 && (
          <FadeIn key="s0" style={{ gap: 22 }}>
            <View style={{ gap: 8 }}>
              <T v="display">Let’s get to{"\n"}know you</T>
              <T v="small" style={{ fontSize: 14, lineHeight: 21 }}>We’ll use this to greet you and to match you with the school’s records.</T>
            </View>
            <Field label="Your name" value={name} onChangeText={(t) => { setName(cleanName(t)); setNameErr(null); }} placeholder="e.g. Rajesh Menon" autoCapitalize="words" autoComplete="name" autoFocus error={nameErr} onSubmitEditing={saveName} returnKeyType="next" />
            <View style={{ gap: 8 }}>
              <T v="label">YOU ARE THEIR… (OPTIONAL)</T>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {RELATIONS.map((r) => <Chip key={r} label={r} active={relation === r} onPress={() => setRelation(relation === r ? undefined : r)} />)}
              </View>
            </View>
            <Button label={saving ? "Saving…" : "Continue"} icon="arrow-forward" onPress={saveName} disabled={saving} />
          </FadeIn>
        )}

        {step === 1 && (
          <FadeIn key="s1" style={{ gap: 20 }}>
            <View style={{ gap: 8 }}>
              <T v="display">Hi {profile.name.split(" ")[0] || parent?.name?.split(" ")[0] || "there"}, who’s{"\n"}in school?</T>
              <T v="small" style={{ fontSize: 14, lineHeight: 21 }}>Add each child studying at Assisi. You can add or change this later from Profile.</T>
            </View>

            {children.map((c) => (
              <Card key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
                <IconTile name="school" tone="sage" size={44} />
                <View style={{ flex: 1 }}>
                  <T v="heading" numberOfLines={1}>{c.name}</T>
                  <T v="small">Class {c.grade}-{c.section}</T>
                </View>
                <Ionicons name="checkmark-circle" size={22} color={colors.sage} />
              </Card>
            ))}

            {loadingKids ? <Skeleton h={96} /> : adding ? (
              <Card style={{ gap: 4, padding: 18 }}>
                <ChildForm
                  submitLabel={children.length ? "Add this child" : "Add child"}
                  onSubmit={async (c) => { await api.addStudent(c); await qc.invalidateQueries(); setAdding(false); }}
                />
              </Card>
            ) : (
              <>
                <Button label="Add another child" icon="add" variant="soft" onPress={() => setAdding(true)} />
                <Button label="Continue" icon="arrow-forward" onPress={() => setStep(2)} />
              </>
            )}
            {adding && children.length > 0 && <Tap onPress={() => setAdding(false)}><T v="small" style={{ textAlign: "center", color: colors.goldDeep }}>Cancel</T></Tap>}
          </FadeIn>
        )}

        {step === 2 && (
          <FadeIn key="s2" style={{ gap: 22 }}>
            <View style={{ gap: 8 }}>
              <T v="display">Stay in the loop</T>
              <T v="small" style={{ fontSize: 14, lineHeight: 21 }}>Get a nudge for new circulars, fee due dates and exam schedules. You can change this anytime.</T>
            </View>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <IconTile name="notifications" tone="gold" size={48} />
              <View style={{ flex: 1 }}><T v="heading">Push notifications</T><T v="small">Circulars, fees and exams</T></View>
              <Switch value={notificationsOn} onValueChange={setNotificationsOn} trackColor={{ true: colors.gold, false: colors.line }} thumbColor={colors.white} {...({ activeThumbColor: colors.white } as object)} />
            </Card>
            <Card tone="alt" style={{ gap: 10 }}>
              <T v="label">YOU’RE SET UP AS</T>
              <T v="heading">{profile.name}{profile.relation ? ` · ${profile.relation}` : ""}</T>
              <T v="small">{children.map((c) => `${c.name.split(" ")[0]} (${c.grade}-${c.section})`).join(", ")}</T>
            </Card>
            <Button label="Start using Assisi Connect" icon="checkmark" onPress={() => { play("success"); completeOnboarding(); }} />
          </FadeIn>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
