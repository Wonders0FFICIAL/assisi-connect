import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../src/api";
import { Rings } from "../src/art/BannerArt";
import { Logo } from "../src/art/Logo";
import { admissionError, cleanAdmission, cleanPhone, phoneDigits, phoneError } from "../src/lib/validate";
import { useSession } from "../src/store/session";
import { colors, fonts, radius, space } from "../src/theme";
import { Button, T, Tap } from "../src/ui/primitives";

export default function Login() {
  const insets = useSafeAreaInsets();
  const signIn = useSession((s) => s.signIn);
  // RN 0.8x types its refs through instance types; a minimal structural type keeps this simple.
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);
  const phoneRef = useRef<{ focus: () => void } | null>(null);
  const [adm, setAdm] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const full = "+91" + phoneDigits(phone);
  const errors = { adm: admissionError(adm), phone: phoneError(phone) };

  async function send() {
    setTouched(true);
    if (errors.adm || errors.phone || busy) return;
    setBusy(true); setError(null);
    try { await api.requestOtp(adm, full); setStep("otp"); setCode(""); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function verify() {
    if (busy) return;
    setBusy(true); setError(null);
    try { const r = await api.verifyOtp(adm, full, code); signIn(r.token, r.parent, r.students, adm); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  // Keep the field being typed in above the keyboard.
  const reveal = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView ref={scroll as never} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 40, paddingHorizontal: space.xxl, gap: 26 }}>
        <View style={styles.ring} pointerEvents="none"><Rings size={260} color={colors.gold} opacity={0.16} /></View>
        <View style={{ gap: 14 }}>
          <View style={styles.logoWrap}><Logo size={44} /></View>
          <T v="display" style={{ fontSize: 34, lineHeight: 40 }}>Welcome to{"\n"}Assisi Connect</T>
          <T v="small" style={{ fontSize: 14, lineHeight: 21 }}>Your child’s school life: circulars, attendance, fees and more, all in one place.</T>
        </View>

        {step === "details" ? (
          <View style={{ gap: 16 }}>
            <View style={{ gap: 8 }}>
              <T v="label">ADMISSION NUMBER</T>
              <TextInput
                value={adm} onChangeText={(t) => setAdm(cleanAdmission(t))} onFocus={reveal} placeholder="e.g. 7089 or 7089P" placeholderTextColor={colors.inkFaint}
                autoCapitalize="characters" autoCorrect={false} maxLength={5} returnKeyType="next" onSubmitEditing={() => phoneRef.current?.focus()} blurOnSubmit={false}
                accessibilityLabel="Admission number" style={[styles.inputRow, styles.text, touched && errors.adm ? styles.bad : null]}
              />
              {touched && errors.adm && <T v="small" style={{ color: colors.terracotta }}>{errors.adm}</T>}
            </View>
            <View style={{ gap: 8 }}>
              <T v="label">PARENT MOBILE NUMBER</T>
              <View style={[styles.inputRow, touched && errors.phone ? styles.bad : null]}>
                <T v="heading" style={{ color: colors.inkSoft }}>+91</T>
                <TextInput
                  ref={phoneRef as never} value={phone} onChangeText={(t) => setPhone(cleanPhone(t))} onFocus={reveal} keyboardType="phone-pad" maxLength={11} placeholder="98765 43210" placeholderTextColor={colors.inkFaint}
                  style={styles.input} accessibilityLabel="Mobile number" onSubmitEditing={send}
                />
              </View>
              {touched && errors.phone && <T v="small" style={{ color: colors.terracotta }}>{errors.phone}</T>}
            </View>
            <Button label={busy ? "Checking…" : "Send OTP"} icon="arrow-forward" onPress={send} disabled={busy} />
            <T v="small" style={{ textAlign: "center" }}>Use the admission number and the mobile number registered with the school office.</T>
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            <View style={styles.sent}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.goldDeep} />
              <View style={{ flex: 1 }}>
                <T v="heading" style={{ fontSize: 14.5 }}>Code sent to +91 {phone}</T>
                <T v="small">Admission no. {adm}</T>
              </View>
            </View>
            <T v="label">ENTER THE 6-DIGIT CODE</T>
            <TextInput
              value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} onFocus={reveal} keyboardType="number-pad" maxLength={6} placeholder="••••••" placeholderTextColor={colors.inkFaint}
              style={[styles.inputRow, styles.otp]} accessibilityLabel="One-time code" autoFocus onSubmitEditing={() => code.length === 6 && verify()}
            />
            <Button label={busy ? "Verifying…" : "Verify & continue"} icon="checkmark" onPress={verify} disabled={code.length !== 6 || busy} />
            <Tap onPress={() => { setStep("details"); setCode(""); setError(null); }}><T v="small" style={{ textAlign: "center", color: colors.goldDeep, fontFamily: fonts.bold }}>Change number</T></Tap>
          </View>
        )}
        {error && (
          <View style={styles.err}><Ionicons name="alert-circle" size={16} color={colors.terracotta} /><T v="small" style={{ color: colors.terracotta, flex: 1 }}>{error}</T></View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", top: -40, right: -90 },
  logoWrap: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, height: 56, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
  input: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.ink, letterSpacing: 1, ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null) },
  text: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, letterSpacing: 1, ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null) },
  otp: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: 10, textAlign: "center", color: colors.ink },
  bad: { borderColor: colors.terracotta },
  sent: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.goldSoft, padding: 14, borderRadius: radius.md },
  err: { flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: colors.terracottaSoft, padding: 12, borderRadius: radius.sm },
});
