import Constants from "expo-constants";
import { View } from "react-native";
import { usingMock } from "../../src/api";
import { HeroArt } from "../../src/art/HeroArt";
import { Logo } from "../../src/art/Logo";
import { colors } from "../../src/theme";
import { Card, Screen, T } from "../../src/ui/primitives";

export default function About() {
  return (
    <Screen title="About">
      <Card style={{ padding: 0 }}>
        <View style={{ alignItems: "center", gap: 6, overflow: "hidden", paddingTop: 28, borderRadius: 22 }}>
        <View style={{ width: 76, height: 76, borderRadius: 26, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}><Logo size={48} /></View>
        <T v="title">Assisi Connect</T>
        <T v="small">Version {Constants.expoConfig?.version ?? "1.0.0"}{usingMock ? " · demo data" : ""}</T>
        <View style={{ marginTop: 12, alignSelf: "stretch", alignItems: "flex-end" }}><HeroArt width={340} height={150} /></View>
        </View>
      </Card>
      <Card style={{ gap: 10 }}>
        <T v="heading">Built for Assisians’ families</T>
        <T v="small" style={{ lineHeight: 20 }}>Assisi Connect brings circulars, attendance, exams, fees, transport and school life into one fast, simple app for the parents of Assisi Vidyaniketan Public School, Kakkanad.</T>
        <T v="small" style={{ lineHeight: 20 }}>One codebase runs on Android, iOS and the web, and talks to the same school backend as the website.</T>
      </Card>
    </Screen>
  );
}
