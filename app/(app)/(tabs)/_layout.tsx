import { Ionicons } from "@expo/vector-icons";

import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { play } from "../../../src/lib/sound";
import { colors, radius, shadow } from "../../../src/theme";
import { T, Tap } from "../../../src/ui/primitives";

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap, string]> = {
  index: ["home", "home-outline", "Home"],
  search: ["search", "search-outline", "Search"],
  profile: ["person", "person-outline", "Profile"],
};

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((r, i) => {
          const focused = state.index === i;
          const [on, off, label] = ICONS[r.name] ?? ICONS.index;
          return (
            <Tap
              key={r.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                if (!focused) { play("tick"); navigateToTab(r.key); }
              }}
              style={[styles.item, focused && styles.itemOn]}
            >
              <Ionicons name={focused ? on : off} size={21} color={focused ? colors.white : colors.inkSoft} />
              {focused && <T v="caption" style={{ color: colors.white, fontSize: 13 }}>{label}</T>}
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  bar: { flexDirection: "row", gap: 6, padding: 6, backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, ...shadow.float },
  item: { height: 48, minWidth: 52, paddingHorizontal: 16, borderRadius: radius.pill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  itemOn: { backgroundColor: colors.ink },
});
