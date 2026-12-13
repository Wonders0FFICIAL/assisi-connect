import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { api } from "../../src/api";
import type { FeedbackInput } from "../../src/api/types";
import { play } from "../../src/lib/sound";
import { colors, fonts, radius } from "../../src/theme";
import { Button, Card, Chip, IconTile, Screen, T, Tap } from "../../src/ui/primitives";

const CATS: FeedbackInput["category"][] = ["Idea", "Bug", "Praise", "Other"];

export default function Feedback() {
  const [category, setCategory] = useState<FeedbackInput["category"]>("Idea");
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send() {
    setState("sending");
    try { await api.submitFeedback({ category, rating, message: message.trim() }); setState("sent"); play("success"); }
    catch { setState("error"); play("error"); }
  }

  if (state === "sent") {
    return (
      <Screen title="Feedback">
        <Card style={{ alignItems: "center", gap: 10, paddingVertical: 40 }}>
          <IconTile name="heart" tone="rose" size={64} />
          <T v="title">Thank you!</T>
          <T v="small" style={{ textAlign: "center", maxWidth: 260 }}>Your feedback goes straight to the team building Assisi Connect.</T>
        </Card>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <Screen title="Feedback" subtitle="Help us make it better">
      <T v="label">WHAT KIND?</T>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>{CATS.map((c) => <Chip key={c} label={c} active={c === category} onPress={() => setCategory(c)} />)}</View>
      <T v="label">HOW IS THE APP?</T>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Tap key={n} onPress={() => setRating(n)} accessibilityLabel={`${n} stars`} hitSlop={6}><Ionicons name={n <= rating ? "star" : "star-outline"} size={34} color={colors.gold} /></Tap>
        ))}
      </View>
      <T v="label">YOUR MESSAGE</T>
      <TextInput value={message} onChangeText={setMessage} multiline placeholder="Tell us what’s working and what isn’t…" placeholderTextColor={colors.inkFaint} accessibilityLabel="Feedback message"
        style={{ minHeight: 140, textAlignVertical: "top", padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink, outlineStyle: "none" } as object} />
      {state === "error" && <T v="small" style={{ color: colors.terracotta }}>Couldn’t send — please try again.</T>}
      <Button label={state === "sending" ? "Sending…" : "Send feedback"} icon="paper-plane-outline" onPress={send} disabled={message.trim().length < 5 || state === "sending"} />
    </Screen>
    </KeyboardAvoidingView>
  );
}
