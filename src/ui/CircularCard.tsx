import { router } from "expo-router";
import { View } from "react-native";
import type { Circular, CircularCategory } from "../api/types";
import { relative } from "../lib/dates";
import { useSession } from "../store/session";
import { colors, Tone } from "../theme";
import { Card, IconName, IconTile, Pill, T } from "./primitives";

export const CATEGORY: Record<CircularCategory, { tone: Tone; icon: IconName }> = {
  General: { tone: "sky", icon: "document-text-outline" },
  Academics: { tone: "gold", icon: "school-outline" },
  Event: { tone: "sage", icon: "calendar-outline" },
  Transport: { tone: "terracotta", icon: "bus-outline" },
  Fees: { tone: "gold", icon: "receipt-outline" },
  Holiday: { tone: "plum", icon: "sunny-outline" },
};

export function CircularCard({ c }: { c: Circular }) {
  const read = useSession((s) => s.read.includes(c.id));
  const cat = CATEGORY[c.category];
  return (
    <Card onPress={() => router.push({ pathname: "/circulars/[id]", params: { id: c.id } })} style={{ flexDirection: "row", gap: 14 }}>
      <IconTile name={cat.icon} tone={cat.tone} size={52} />
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {c.important && <Pill label="IMPORTANT" tone="terracotta" dot />}
            <Pill label={c.category.toUpperCase()} tone={cat.tone} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {!read && <View accessibilityLabel="Unread" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.terracotta }} />}
            <T v="caption">{relative(c.date)}</T>
          </View>
        </View>
        <T v="heading" numberOfLines={2}>{c.title}</T>
        <T v="small" numberOfLines={2}>{c.summary}</T>
      </View>
    </Card>
  );
}
