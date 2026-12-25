import { View } from "react-native";
import { useSchoolInfo } from "../../src/api/hooks";
import { Logo } from "../../src/art/Logo";
import { openUrl } from "../../src/lib/open";
import { colors } from "../../src/theme";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Card, IconName, IconTile, Screen, SectionTitle, SkeletonList, T, Tap } from "../../src/ui/primitives";

export default function School() {
  const q = useSchoolInfo();
  const { data: s, isLoading } = q;
  const rows = s ? ([
    ["call-outline", "Phone", s.phone, `tel:${s.phone.replace(/\s/g, "")}`],
    ["mail-outline", "Email", s.email, `mailto:${s.email}`],
    ["globe-outline", "Website", s.website.replace(/^https?:\/\//, "").replace(/\/$/, ""), s.website],
    ["location-outline", "Address", s.address, s.mapsUrl],
    ["time-outline", "Office hours", s.timings, ""],
  ] as [IconName, string, string, string][]).filter(([, , value]) => value && !value.includes("000 0000")) : [];

  return (
    <Screen state={q} title="School Info">
      {isLoading || !s ? <SkeletonList n={3} h={84} /> : (
        <>
          <Card style={{ alignItems: "center", gap: 8, paddingVertical: 26 }}>
            <View style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}><Logo size={54} /></View>
            <T v="title" style={{ textAlign: "center" }}>{s.name}</T>
            <T v="small">{s.tagline}</T>
            <View style={{ flexDirection: "row", gap: 24, marginTop: 8 }}>
              {s.facts.map((f) => <View key={f.label} style={{ alignItems: "center" }}><T v="heading">{f.value}</T><T v="caption">{f.label}</T></View>)}
            </View>
          </Card>
          <Card onPress={() => router.push("/teachers")} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <IconTile name="people-outline" tone="sage" size={48} />
            <View style={{ flex: 1 }}><T v="heading">Our faculty</T><T v="small">Names, subjects and qualifications</T></View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
          </Card>
          <SectionTitle title="Contact" />
          <Card style={{ paddingVertical: 6 }}>
            {rows.map(([icon, label, value, url], i) => (
              <Tap key={label} onPress={() => url && openUrl(url)} disabled={!url} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                <IconTile name={icon} size={40} />
                <View style={{ flex: 1 }}><T v="label" style={{ fontSize: 9.5 }}>{label.toUpperCase()}</T><T v="body" style={{ fontSize: 14 }}>{value}</T></View>
              </Tap>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
