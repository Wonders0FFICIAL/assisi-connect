import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { useTransport } from "../../src/api/hooks";
import { openUrl } from "../../src/lib/open";
import { colors, tones } from "../../src/theme";
import { Button, Card, Empty, IconTile, Pill, Screen, SectionTitle, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

export default function Transport() {
  const q = useTransport();
  const { data, isLoading } = q;
  return (
    <Screen state={q} title="Transport">
      <StudentSwitcher />
      {isLoading ? <SkeletonList n={3} h={88} /> : !data ? <Empty icon="bus-outline" title="No school bus" hint="This child is not on a school bus route. Ask the school office if this looks wrong." /> : (
        <>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <IconTile name="bus" tone="terracotta" size={54} />
              <View style={{ flex: 1 }}><T v="heading">{data.busNo}</T><T v="small">{data.route}</T></View>
              <Pill label={data.status.toUpperCase()} tone={data.status === "On time" ? "sage" : "terracotta"} dot />
            </View>
            {data.notice ? <T v="small" style={{ color: data.status === "On time" ? colors.inkSoft : colors.terracotta }}>{data.notice}</T> : null}
          </Card>

          <SectionTitle title="Route" />
          <Card style={{ paddingVertical: 10 }}>
            {data.stops.map((s, i) => {
              const last = i === data.stops.length - 1;
              const color = s.state === "done" ? colors.sage : s.state === "next" ? colors.gold : colors.line;
              return (
                <View key={s.name} style={{ flexDirection: "row", gap: 14, minHeight: 58 }}>
                  <View style={{ alignItems: "center", width: 22 }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: s.state === "upcoming" ? colors.surface : color, borderWidth: 2, borderColor: color, alignItems: "center", justifyContent: "center", marginTop: 6 }}>
                      {s.state === "done" && <Ionicons name="checkmark" size={13} color={colors.white} />}
                      {s.state === "next" && <Ionicons name="bus" size={12} color={colors.white} />}
                    </View>
                    {!last && <View style={{ flex: 1, width: 2, backgroundColor: s.state === "done" ? colors.sage : colors.line }} />}
                  </View>
                  <View style={{ flex: 1, paddingTop: 6, paddingBottom: 14 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <T v="heading" style={{ fontSize: 14.5 }}>{s.name}</T>
                      <T v="caption">{s.time}</T>
                    </View>
                    {s.mine && <View style={{ marginTop: 4 }}><Pill label="YOUR STOP" tone="gold" /></View>}
                  </View>
                </View>
              );
            })}
          </Card>

          <SectionTitle title="Bus attendant" />
          {[["Attendant", data.attendant]].map(([role, c]) => {
            const p = c as { name: string; phone: string };
            return (
              <Card key={role as string} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1 }}><T v="label" style={{ fontSize: 9.5 }}>{(role as string).toUpperCase()}</T><T v="heading">{p.name}</T></View>
                <View style={{ width: 120 }}><Button label="Call" icon="call" variant="soft" onPress={() => openUrl(`tel:${p.phone}`)} /></View>
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}
