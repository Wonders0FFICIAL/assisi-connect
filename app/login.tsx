import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, usingMock } from "../src/api";
import { HeroArt } from "../src/art/HeroArt";
import { Logo } from "../src/art/Logo";
import { useSession } from "../src/store/session";
import { colors, fonts, radius, space } from "../src/theme";
import { Button, T, Tap } from "../src/ui/primitives";

export default function Login() {
  const insets = useSafeAreaInsets();
  const signIn = useSession((s) => s.signIn);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const digits = phone.replace(/\D/g, "");
  const phoneOk = digits.length === 10;

  async function send() {
    setBusy(true); setError(null);
    try { await api.requestOtp("+91" + digits); setStep("otp"); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setError(null);
    try { const r = await api.verifyOtp("+91" + digits, code); signIn(r.token, r.parent); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24 }}>
        <View style={{ paddingHorizontal: space.xxl, gap: 14 }}>
          <View style={styles.logoWrap}><Logo size={44} /></View>
          <T v="display" style={{ fontSize: 34, lineHeight: 40 }}>Welcome to{"\n"}Assisi Connect</T>
          <T v="small" style={{ fontSize: 14, lineHeight: 21 }}>Everything about your child’s school life — circulars, fees, exams and more — in one calm place.</T>
        </View>

        <View style={{ alignItems: "flex-end", marginTop: 8 }}><HeroArt width={360} height={170} /></View>

        <View style={{ paddingHorizontal: space.xxl, gap: 14, marginTop: 4 }}>
          {step === "phone" ? (
            <>
              <T v="label">PARENT MOBILE NUMBER</T>
              <View style={styles.inputRow}>
                <T v="heading" style={{ color: colors.inkSoft }}>+91</T>
                <TextInput
                  value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={14} placeholder="98765 43210" placeholderTextColor={colors.inkFaint}
                  style={styles.input} accessibilityLabel="Mobile number" onSubmitEditing={() => phoneOk && send()}
                />
              </View>
              <Button label={busy ? "Sending…" : "Send OTP"} icon="arrow-forward" onPress={send} disabled={!phoneOk || busy} />
              <T v="small" style={{ textAlign: "center" }}>Use the number registered with the school office.</T>
            </>
          ) : (
            <>
              <T v="label">ENTER THE 6-DIGIT CODE SENT TO +91 {digits}</T>
              <TextInput
                value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="••••••" placeholderTextColor={colors.inkFaint}
                style={[styles.inputRow, styles.otp]} accessibilityLabel="One-time code" autoFocus onSubmitEditing={() => code.length === 6 && verify()}
              />
              <Button label={busy ? "Verifying…" : "Verify & continue"} icon="checkmark" onPress={verify} disabled={code.length !== 6 || busy} />
              <Tap onPress={() => { setStep("phone"); setCode(""); setError(null); }}><T v="small" style={{ textAlign: "center", color: colors.goldDeep, fontFamily: fonts.bold }}>Use a different number</T></Tap>
            </>
          )}
          {error && (
            <View style={styles.err}><Ionicons name="alert-circle" size={16} color={colors.terracotta} /><T v="small" style={{ color: colors.terracotta, flex: 1 }}>{error}</T></View>
          )}
          {usingMock && <T v="caption" style={{ textAlign: "center", color: colors.inkFaint }}>Demo mode · any 10-digit number · OTP 123456</T>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logoWrap: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, height: 56, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
  input: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.ink, letterSpacing: 1, ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null) },
  otp: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: 10, textAlign: "center", color: colors.ink },
  err: { flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: colors.terracottaSoft, padding: 12, borderRadius: radius.sm },
});
