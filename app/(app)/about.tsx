import Constants from "expo-constants";
import { View } from "react-native";
import { Logo } from "../../src/art/Logo";
import { colors } from "../../src/theme";
import { Card, Screen, T } from "../../src/ui/primitives";

export default function About() {
  return (
    <Screen title="About">
      <Card style={{ alignItems: "center", gap: 6, paddingVertical: 30 }}>
        <View style={{ width: 80, height: 80, borderRadius: 27, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}><Logo size={50} /></View>
        <T v="title">Assisi Connect</T>
        <T v="small">Version {Constants.expoConfig?.version ?? "1.0.0"}</T>
      </Card>
      <Card style={{ gap: 10 }}>
        <T v="heading">Made for Assisi families</T>
        <T v="small" style={{ lineHeight: 20 }}>Assisi Connect keeps parents close to school life — circulars, attendance, exams, fees, homework and more — all in one simple app.</T>
      </Card>
      <Card style={{ gap: 12 }}>
        <T v="heading">Built by two Assisians</T>
        <T v="small" style={{ lineHeight: 20 }}>This app was designed and built by two students of Assisi Vidyaniketan, Ryan and Johaan, to make everyday school updates easier for parents.</T>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {["Ryan", "Johaan"].map((n, i) => (
            <View key={n} style={{ flex: 1, alignItems: "center", gap: 8, paddingVertical: 16, borderRadius: 18, backgroundColor: i ? colors.sageSoft : colors.goldSoft }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: i ? colors.sage : colors.gold, alignItems: "center", justifyContent: "center" }}><T v="title" style={{ color: colors.white, fontSize: 20, lineHeight: 26 }}>{n[0]}</T></View>
              <T v="heading" style={{ fontSize: 15 }}>{n}</T>
            </View>
          ))}
        </View>
      </Card>
      <T v="caption" style={{ textAlign: "center" }}>Made with care at Assisi Vidyaniketan</T>
    </Screen>
  );
}
