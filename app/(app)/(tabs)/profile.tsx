import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Alert, Platform, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../src/api";
import { useStudents } from "../../../src/api/hooks";
import { Logo } from "../../../src/art/Logo";
import { useSession } from "../../../src/store/session";
import { colors, space } from "../../../src/theme";
import { Card, IconTile, Row, SectionTitle, SkeletonList, T, Tap } from "../../../src/ui/primitives";

const AVATAR = ["#E8A23A", "#6E9A5F", "#5C8DC4", "#A8689C"];

const confirm = (title: string, msg: string, action: string, onYes: () => void) => {
  if (Platform.OS === "web") {
    if ((globalThis as { confirm?: (m: string) => boolean }).confirm?.(`${title}\n${msg}`)) onYes();
    return;
  }
  Alert.alert(title, msg, [{ text: "Cancel", style: "cancel" }, { text: action, style: "destructive", onPress: onYes }]);
};

export default function Profile() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { parent, notificationsOn, setNotificationsOn, signOut, saved } = useSession();
  const { data: students = [], isLoading } = useStudents();
  const name = parent?.name || "Parent";
  const phone = parent?.phone ? `+91 ${parent.phone.slice(3, 8)} ${parent.phone.slice(8)}` : "";

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: space.xl, paddingBottom: 130, gap: space.lg }} showsVerticalScrollIndicator={false}>
      <T v="display">Profile</T>

      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 62, height: 62, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}><Logo size={36} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="title" numberOfLines={2} style={{ fontSize: 21 }}>{name}</T>
          <T v="small" numberOfLines={1}>{[parent?.relation, phone].filter(Boolean).join(" · ")}</T>
        </View>
      </Card>

      <SectionTitle title="My children" action="+ Add" onAction={() => router.push("/add-child")} />
      {isLoading ? <SkeletonList n={2} h={72} /> : students.length === 0 ? (
        <Card tone="alt" onPress={() => router.push("/add-child")} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconTile name="person-add-outline" tone="gold" size={46} />
          <View style={{ flex: 1 }}><T v="heading">Add your child</T><T v="small">Link a student to see their circulars, fees and results.</T></View>
        </Card>
      ) : students.map((s, i) => {
        const details = ([["Admission no.", s.admissionNo], ["House", s.house], ["Class teacher", s.classTeacher], ["Roll no.", s.rollNo ? String(s.rollNo) : undefined]] as [string, string | undefined][]).filter(([, v]) => !!v);
        return (
          <Card key={s.id} style={{ gap: 12 }}>
            <Row>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: AVATAR[i % 4], alignItems: "center", justifyContent: "center" }}><T v="heading" style={{ color: colors.white, fontSize: 19 }}>{s.name[0]}</T></View>
              <View style={{ flex: 1, minWidth: 0 }}><T v="heading" numberOfLines={2}>{s.name}</T><T v="small">Class {s.grade}-{s.section}</T></View>
              <Tap
                accessibilityLabel={`Remove ${s.name}`} hitSlop={10}
                onPress={() => confirm(`Remove ${s.name.split(" ")[0]}?`, students.length === 1 ? "This is your only child on this account, so you’ll be signed out. You can sign in again anytime with the admission number." : "They’ll be unlinked from your account. You can add them again with their admission number.", "Remove", async () => { try { await api.removeStudent(s.id); if (students.length === 1) signOut(); else await qc.invalidateQueries(); } catch { Alert.alert("Couldn’t remove", "Please check your connection and try again."); } })}
              ><Ionicons name="trash-outline" size={19} color={colors.inkFaint} /></Tap>
            </Row>
            {details.length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
                {details.map(([k, v]) => (
                  <View key={k} style={{ width: "50%", paddingRight: 8 }}><T v="label" style={{ fontSize: 9.5 }}>{k.toUpperCase()}</T><T v="body" numberOfLines={1} style={{ fontSize: 13.5 }}>{v}</T></View>
                ))}
              </View>
            )}
          </Card>
        );
      })}

      <SectionTitle title="Settings" />
      <Card style={{ gap: 4, paddingVertical: 8 }}>
        <Row style={{ paddingVertical: 8 }}>
          <IconTile name="notifications-outline" size={40} tone="gold" />
          <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Push notifications</T><T v="small">Circulars, fees and exam alerts</T></View>
          <Switch value={notificationsOn} onValueChange={setNotificationsOn} trackColor={{ true: colors.gold, false: colors.line }} thumbColor={colors.white} {...({ activeThumbColor: colors.white } as object)} />
        </Row>
        <Tap onPress={() => router.push({ pathname: "/circulars", params: { filter: "Saved" } })}>
          <Row style={{ paddingVertical: 8 }}>
            <IconTile name="bookmark-outline" size={40} tone="sky" />
            <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Saved circulars</T><T v="small">{saved.length} bookmarked</T></View>
            <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
          </Row>
        </Tap>
        <Tap onPress={() => router.push("/feedback")}>
          <Row style={{ paddingVertical: 8 }}>
            <IconTile name="chatbubble-ellipses-outline" size={40} tone="plum" />
            <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>Send feedback</T></View>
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

      <Tap onPress={() => confirm("Sign out?", "You’ll need an OTP to sign back in.", "Sign out", signOut)} style={{ height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.terracottaSoft, flexDirection: "row", gap: 8 }}>
        <Ionicons name="log-out-outline" size={18} color={colors.terracotta} /><T v="heading" style={{ color: colors.terracotta }}>Sign out</T>
      </Tap>
    </ScrollView>
  );
}
