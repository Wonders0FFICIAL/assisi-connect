import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { useAlerts } from "../api/hooks";
import { relative } from "../lib/dates";
import { colors, radius, space } from "../theme";
import { T } from "./primitives";

/** Emergency alerts from the school office. They stay at the top until they expire or the office ends them. */
export function AlertBanner() {
  const list = useAlerts().data ?? [];
  if (!list.length) return null;
  return (
    <View style={{ paddingHorizontal: space.lg, gap: 10 }}>
      {list.map((a) => {
        const urgent = a.level === "urgent";
        return (
          <View key={a.id} accessibilityRole="alert" style={{ flexDirection: "row", gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: urgent ? "#FDECEA" : "#E8F1FB", borderWidth: 1, borderColor: urgent ? "#F2B8B2" : "#B9D3EF" }}>
            <Ionicons name={urgent ? "warning" : "information-circle"} size={22} color={urgent ? "#B3261E" : "#1D4F91"} style={{ marginTop: 1 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <T v="heading" style={{ fontSize: 15, color: urgent ? "#7A1712" : "#12345E" }}>{a.title}</T>
              <T v="body" style={{ fontSize: 13.5, lineHeight: 19, color: colors.ink }}>{a.body}</T>
              <T v="caption" style={{ color: colors.inkSoft }}>{relative(a.at.slice(0, 10))}</T>
            </View>
          </View>
        );
      })}
    </View>
  );
}
