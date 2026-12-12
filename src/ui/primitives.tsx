import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRefresh } from "../lib/refresh";
import { colors, fonts, radius, shadow, space, Tone, tones } from "../theme";

export type IconName = keyof typeof Ionicons.glyphMap;

/* ---------- Text ---------- */
type Variant = "display" | "title" | "heading" | "body" | "small" | "caption" | "label";
const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.ink },
  heading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, color: colors.ink },
  small: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: colors.inkSoft },
  caption: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.inkSoft },
  label: { fontFamily: fonts.extrabold, fontSize: 10.5, lineHeight: 13, letterSpacing: 0.8, color: colors.inkSoft },
};
export function T({ v = "body", style, ...p }: TextProps & { v?: Variant }) {
  return <Text {...p} style={[variants[v], style]} />;
}

/* ---------- Pressable with feedback ---------- */
export function Tap({ onPress, style, haptic = true, children, ...rest }: PressableProps & { haptic?: boolean; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={(e) => {
        if (haptic && Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.82, transform: [{ scale: 0.985 }] }]}
    >
      {children}
    </Pressable>
  );
}

/* ---------- Layout ---------- */
export function Card({ style, children, onPress, tone }: { style?: StyleProp<ViewStyle>; children: ReactNode; onPress?: () => void; tone?: "plain" | "alt" }) {
  const s = [styles.card, tone === "alt" && { backgroundColor: colors.surfaceAlt, ...{ shadowOpacity: 0 } }, style];
  if (onPress) return <Tap onPress={onPress} style={s}>{children}</Tap>;
  return <View style={s}>{children}</View>;
}

export function IconTile({ name, tone = "gold", size = 44 }: { name: IconName; tone?: Tone; size?: number }) {
  const t = tones[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={name} size={size * 0.5} color={t.fg} />
    </View>
  );
}

export function Pill({ label, tone = "gold", dot, solid }: { label: string; tone?: Tone; dot?: boolean; solid?: boolean }) {
  const t = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: solid ? t.fg : t.bg }]}>
      {dot && <View style={[styles.dot, { backgroundColor: solid ? colors.white : t.fg }]} />}
      <T v="label" style={{ color: solid ? colors.white : t.fg, fontSize: 9.5 }}>{label}</T>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityState={{ selected: !!active }} style={[styles.chip, active && styles.chipActive]}>
      <T v="caption" style={{ color: active ? colors.white : colors.inkSoft, fontFamily: fonts.bold, fontSize: 12.5 }}>{label}</T>
    </Tap>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <T v="title" style={{ fontSize: 20, lineHeight: 26 }}>{title}</T>
      {action && (
        <Tap onPress={onAction} hitSlop={10}>
          <T v="caption" style={{ color: colors.goldDeep, fontFamily: fonts.bold, fontSize: 12.5 }}>{action}</T>
        </Tap>
      )}
    </View>
  );
}

export function Empty({ icon = "leaf-outline", title, hint }: { icon?: IconName; title: string; hint?: string }) {
  return (
    <View style={{ alignItems: "center", paddingVertical: 48, gap: 8 }}>
      <IconTile name={icon} tone="gold" size={56} />
      <T v="heading">{title}</T>
      {hint && <T v="small" style={{ textAlign: "center", maxWidth: 260 }}>{hint}</T>}
    </View>
  );
}

export function Skeleton({ h = 80, style }: { h?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: h, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }, style]} />;
}

export function ProgressBar({ value, tone = "gold", height = 8 }: { value: number; tone?: Tone; height?: number }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: "100%", borderRadius: height, backgroundColor: tones[tone].fg }} />
    </View>
  );
}

export function Button({ label, icon, onPress, variant = "solid", disabled }: { label: string; icon?: IconName; onPress: () => void; variant?: "solid" | "outline" | "soft"; disabled?: boolean }) {
  const solid = variant === "solid";
  const soft = variant === "soft";
  const fg = solid ? colors.white : colors.goldDeep;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        solid && { backgroundColor: colors.gold },
        soft && { backgroundColor: colors.goldSoft },
        variant === "outline" && { borderWidth: 1.5, borderColor: colors.gold },
        disabled && { opacity: 0.5 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <T v="heading" style={{ color: fg, fontSize: 14.5 }}>{label}</T>
    </Tap>
  );
}

/* ---------- Screen scaffolding ---------- */
export function Screen({ title, children, right, back = true, scroll = true, padBottom = 24, subtitle }: { title: string; subtitle?: string; children: ReactNode; right?: ReactNode; back?: boolean; scroll?: boolean; padBottom?: number }) {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = useRefresh();
  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      {back && (
        <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityLabel="Back" style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Tap>
      )}
      <View style={{ flex: 1 }}>
        <T v="title" numberOfLines={1}>{title}</T>
        {subtitle && <T v="small" numberOfLines={1}>{subtitle}</T>}
      </View>
      {right}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      {scroll ? (
        <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.gold]} />} contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: padBottom + insets.bottom, gap: space.lg }} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: space.xl }}>{children}</View>
      )}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap: space.md }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, ...shadow.card },
  pill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4.5, borderRadius: radius.pill, alignSelf: "flex-start" },
  dot: { width: 5, height: 5, borderRadius: 5 },
  chip: { paddingHorizontal: 16, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  sectionRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: space.sm },
  btn: { height: 50, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  header: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.xl, paddingBottom: space.lg },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
});
