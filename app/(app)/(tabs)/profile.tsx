import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Platform, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStudents } from "../../../src/api/hooks";
import { usingMock } from "../../../src/api";
import { Logo } from "../../../src/art/Logo";
import { useSession } from "../../../src/store/session";
import { colors, space } from "../../../src/theme";
import { Card, IconTile, Row, SectionTitle, T, Tap } from "../../../src/ui/primitives";

const AVATAR = ["#E8A23A", "#6E9A5F", "#5C8DC4", "#A8689C"];

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { parent, notificationsOn, setNotificationsOn, signOut, saved } = useSession();
  const students = useStudents().data ?? [];

  function confirmSignOut() {
    if (Platform.OS === "web") return signOut();
    Alert.alert("Sign out?", "You’ll need an OTP to sign back in.", [{ text: "Cancel", style: "cancel" }, { text: "Sign out", style: "destructive", onPress: signOut }]);
  }

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: space.xl, paddingBottom: 130, gap: space.lg }} showsVerticalScrollIndicator={false}>
      <T v="display">Profile</T>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 62, height: 62, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}><Logo size={36} /></View>
        <View style={{ flex: 1 }}>
          <T v="title" style={{ fontSize: 21 }}>{parent?.name}</T>
          <T v="small">{parent?.phone}</T>
          {parent?.email && <T v="small">{parent.email}</T>}
        </View>
      </Card>

      <SectionTitle title="My children" />
      {students.map((s, i) => (
        <Card key={s.id} style={{ gap: 12 }}>
          <Row>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: AVATAR[i % 4], alignItems: "center", justifyContent: "center" }}><T v="heading" style={{ color: colors.white, fontSize: 19 }}>{s.name[0]}</T></View>
            <View style={{ flex: 1 }}><T v="heading">{s.name}</T><T v="small">Grade {s.grade}-{s.section} · Roll {s.rollNo}</T></View>
          </Row>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
            {[["Admission no.", s.admissionNo], ["House", s.house], ["Class teacher", s.classTeacher], ["Date of birth", s.dob.split("-").reverse().join("/")]].map(([k, v]) => (
              <View key={k} style={{ width: "50%" }}><T v="label" style={{ fontSize: 9.5 }}>{k.toUpperCase()}</T><T v="body" style={{ fontSize: 13.5 }}>{v}</T></View>
            ))}
          </View>
        </Card>
      ))}

      <SectionTitle title="Settings" />
      <Card style={{ gap: 4, paddingVertical: 8 }}>
        <Row style={{ paddingVertical: 8 }}>
          <IconTile name="notifications-outline" size={40} tone="gold" />
          <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Push notifications</T><T v="small">Circulars, fees and exam alerts</T></View>
          <Switch value={notificationsOn} onValueChange={setNotificationsOn} trackColor={{ true: colors.gold, false: colors.line }} thumbColor={colors.white} />
        </Row>
        <Tap onPress={() => router.push("/circulars")}>
          <Row style={{ paddingVertical: 8 }}>
            <IconTile name="bookmark-outline" size={40} tone="sky" />
            <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Saved circulars</T><T v="small">{saved.length} bookmarked</T></View>
            <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
          </Row>
        </Tap>
        <Tap onPress={() => router.push("/about")}>
          <Row style={{ paddingVertical: 8 }}>
            <IconTile name="information-circle-outline" size={40} tone="sage" />
            <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>About Assisi Connect</T></View>
            <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
          </Row>
        </Tap>
      </Card>

      <Tap onPress={confirmSignOut} style={{ height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.terracottaSoft, flexDirection: "row", gap: 8 }}>
        <Ionicons name="log-out-outline" size={18} color={colors.terracotta} /><T v="heading" style={{ color: colors.terracotta }}>Sign out</T>
      </Tap>
      {usingMock && <T v="caption" style={{ textAlign: "center", color: colors.inkFaint }}>Running on demo data</T>}
    </ScrollView>
  );
}
