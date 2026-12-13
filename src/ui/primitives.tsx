import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  RefreshControl,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextInput,
  TextInputProps,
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
  caption: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, color: colors.inkSoft },
  label: { fontFamily: fonts.extrabold, fontSize: 10.5, lineHeight: 15, letterSpacing: 0.8, color: colors.inkSoft },
};
export function T({ v = "body", style, ...p }: TextProps & { v?: Variant }) {
  return <Text maxFontSizeMultiplier={1.25} {...p} style={[variants[v], style]} />;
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
      <T v="label" style={{ color: solid ? colors.white : t.fg, fontSize: 9.5, lineHeight: 14 }}>{label}</T>
    </View>
  );
}

export function Chip({ label, active, onPress, compact }: { label: string; active?: boolean; onPress: () => void; compact?: boolean }) {
  return (
    <Tap onPress={onPress} accessibilityState={{ selected: !!active }} style={[styles.chip, compact && { minWidth: 46, paddingHorizontal: 10 }, active && styles.chipActive]}>
      <T v="caption" style={{ color: active ? colors.white : colors.inkSoft, fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 18 }}>{label}</T>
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

export function Skeleton({ h = 80, w, style }: { h?: number; w?: number | `${number}%`; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 750, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.55, duration: 750, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: radius.lg, backgroundColor: colors.line, opacity: o }, style]} />;
}

export function SkeletonList({ n = 3, h = 96 }: { n?: number; h?: number }) {
  return <View style={{ gap: space.md }}>{Array.from({ length: n }, (_, i) => <Skeleton key={i} h={h} />)}</View>;
}

/** Gentle entrance for freshly shown content. */
export function FadeIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 320, delay, useNativeDriver: true }).start(); }, [v, delay]);
  return <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }, style]}>{children}</Animated.View>;
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return (
    <View style={{ alignItems: "center", paddingVertical: 48, gap: 10 }}>
      <IconTile name="cloud-offline-outline" tone="terracotta" size={60} />
      <T v="heading">Couldn’t load this</T>
      <T v="small" style={{ textAlign: "center", maxWidth: 260 }}>{message ?? "Check your internet connection and try again."}</T>
      {onRetry && <View style={{ width: 160, marginTop: 6 }}><Button label="Try again" icon="refresh" variant="soft" onPress={onRetry} /></View>}
    </View>
  );
}

/** Labelled text input with focus ring and inline error. */
export function Field({ label, error, hint, style, ...rest }: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{label.toUpperCase()}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkFaint}
        maxFontSizeMultiplier={1.25}
        {...rest}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        style={[{ height: 54, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: error ? colors.terracotta : focus ? colors.gold : colors.line, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }, Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null, style]}
      />
      {error ? <T v="small" style={{ color: colors.terracotta }}>{error}</T> : hint ? <T v="small">{hint}</T> : null}
    </View>
  );
}

export function ProgressBar({ value, tone = "gold", height = 8, color, track }: { value: number; tone?: Tone; height?: number; color?: string; track?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const target = Math.max(0, Math.min(1, value));
  useEffect(() => { Animated.timing(v, { toValue: target, duration: 800, delay: 120, useNativeDriver: false }).start(); }, [v, target]);
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? colors.surfaceAlt, overflow: "hidden" }}>
      <Animated.View style={{ width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }), height: "100%", borderRadius: height, backgroundColor: color ?? tones[tone].fg }} />
    </View>
  );
}

/** Number that counts up to its value. */
export function CountUp({ value, format = (n: number) => String(Math.round(n)), v = "title", style, duration = 900 }: { value: number; format?: (n: number) => string; v?: Variant; style?: StyleProp<TextStyle>; duration?: number }) {
  const [shown, setShown] = useState(0);
  const last = useRef(0); // continue from the previous number instead of restarting at 0
  useEffect(() => {
    const a = new Animated.Value(last.current);
    const id = a.addListener(({ value: x }) => { last.current = x; setShown(x); });
    Animated.timing(a, { toValue: value, duration, useNativeDriver: false }).start();
    return () => a.removeListener(id);
  }, [value, duration]);
  return <T v={v} style={style}>{format(shown)}</T>;
}

/** Bounces its children whenever `trigger` changes (e.g. a bookmark toggle). */
export function Pop({ trigger, children }: { trigger: unknown; children: ReactNode }) {
  const s = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    Animated.sequence([
      Animated.timing(s, { toValue: 1.35, duration: 110, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [trigger, s]);
  return <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>;
}

/** Scales in on mount (success moments). */
export function PopIn({ children }: { children: ReactNode }) {
  const s = useRef(new Animated.Value(0.4)).current;
  useEffect(() => { Animated.spring(s, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start(); }, [s]);
  return <Animated.View style={{ transform: [{ scale: s }], opacity: s.interpolate({ inputRange: [0.4, 1], outputRange: [0, 1] }) }}>{children}</Animated.View>;
}

/** Gentle up-and-down drift for illustrations. */
export function Float({ children, amplitude = 4, duration = 2600, style }: { children: ReactNode; amplitude?: number; duration?: number; style?: StyleProp<ViewStyle> }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue: 1, duration, useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [y, duration]);
  return <Animated.View style={[{ transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitude] }) }] }, style]}>{children}</Animated.View>;
}

/** Fades list items in one after another. */
export function Stagger({ children, index, step = 55 }: { children: ReactNode; index: number; step?: number }) {
  return <FadeIn delay={Math.min(index, 9) * step}>{children}</FadeIn>;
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
type QueryLike = { isLoading: boolean; isError: boolean; isPending: boolean; fetchStatus: string; refetch: () => unknown };

/** Page shell. Pass the page's query as `state` to get skeleton / error / "add a child" handling for free. */
export function Screen({ title, children, right, back = true, scroll = true, padBottom = 24, subtitle, state, skeleton }: { title: string; subtitle?: string; children: ReactNode; right?: ReactNode; back?: boolean; scroll?: boolean; padBottom?: number; state?: QueryLike; skeleton?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = useRefresh();
  const needsChild = !!state && state.isPending && state.fetchStatus === "idle";
  const body = !state ? children
    : needsChild ? <Empty icon="people-outline" title="Add your child" hint="Link a child to see their information here." />
    : state.isError ? <ErrorState onRetry={() => state.refetch()} />
    : state.isLoading ? (skeleton ?? <SkeletonList />)
    : children;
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
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: space.xl }}>{body}</View>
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
