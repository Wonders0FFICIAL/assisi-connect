import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ReactElement, useCallback, useEffect, useRef, useState } from "react";
import { Animated, NativeScrollEvent, NativeSyntheticEvent, StyleSheet, useWindowDimensions, View } from "react-native";
import { AlbumArt, BalloonArt, BookArt, BusArt, CoinArt, MedalArt, PartyArt, Rings } from "../art/BannerArt";
import { HeroArt } from "../art/HeroArt";
import { colors, fonts, radius, shadow } from "../theme";
import { Float, T, Tap } from "./primitives";

export type Banner = {
  id: string;
  tag: string;
  title: string;
  sub?: string;
  cta: string;
  href: string;
  params?: Record<string, string>;
  gradient: [string, string, string?];
  /** text colour + CTA pill colours */
  ink: string;
  tagBg: string;
  tagFg: string;
  ctaBg: string;
  ctaFg: string;
  art: "school" | "coin" | "book" | "party" | "balloon" | "bus" | "album" | "medal";
};

const ART: Record<Banner["art"], () => ReactElement> = {
  school: () => <HeroArt width={230} height={118} />,
  coin: () => <CoinArt width={150} height={112} />,
  book: () => <BookArt width={150} height={112} />,
  party: () => <PartyArt width={150} height={112} />,
  balloon: () => <BalloonArt width={150} height={112} />,
  bus: () => <BusArt width={150} height={112} />,
  album: () => <AlbumArt width={150} height={112} />,
  medal: () => <MedalArt width={150} height={112} />,
};

const HEIGHT = 178;
const GAP = 12;
const SIDE = 20;
const SHADOW_ROOM = 22; // keeps shadows from being clipped by the horizontal scroller
const AUTOPLAY_MS = 6000;

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const { width: win } = useWindowDimensions();
  const cardW = Math.min(win, 480) - SIDE * 2;
  const step = cardW + GAP;
  const ref = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [page, setPage] = useState(0);
  const paused = useRef(false);

  const go = useCallback((i: number) => ref.current?.scrollTo({ x: i * step, animated: true }), [step]);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => {
      if (paused.current) { paused.current = false; return; }
      setPage((p) => { const n = (p + 1) % banners.length; go(n); return n; });
    }, AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [banners.length, go]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / step));

  return (
    <View>
      <Animated.ScrollView
        ref={ref as never}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        onScrollBeginDrag={() => { paused.current = true; }}
        onMomentumScrollEnd={onEnd}
        onScrollEndDrag={onEnd}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        // Extra vertical padding = room for the card shadow so the scroller doesn't clip it.
        style={{ marginVertical: -SHADOW_ROOM + 6 }}
        contentContainerStyle={{ paddingHorizontal: SIDE, paddingTop: SHADOW_ROOM - 6, paddingBottom: SHADOW_ROOM + 6, gap: GAP }}
      >
        {banners.map((b, i) => <BannerCard key={b.id} b={b} width={cardW} index={i} step={step} scrollX={scrollX} />)}
      </Animated.ScrollView>
      {banners.length > 1 && (
        <View style={styles.dots} accessibilityRole="tablist">
          {banners.map((b, i) => (
            <Tap key={b.id} haptic={false} onPress={() => { setPage(i); go(i); }} hitSlop={8} accessibilityLabel={`Banner ${i + 1}`} accessibilityState={{ selected: i === page }}>
              <View style={[styles.dot, i === page && styles.dotOn]} />
            </Tap>
          ))}
        </View>
      )}
    </View>
  );
}

function BannerCard({ b, width, index, step, scrollX }: { b: Banner; width: number; index: number; step: number; scrollX: Animated.Value }) {
  const Art = ART[b.art];
  const input = [(index - 1) * step, index * step, (index + 1) * step];
  // Neighbouring cards sit slightly smaller; the art slides at a different speed for depth.
  const scale = scrollX.interpolate({ inputRange: input, outputRange: [0.94, 1, 0.94], extrapolate: "clamp" });
  const artX = scrollX.interpolate({ inputRange: input, outputRange: [-36, 0, 36], extrapolate: "clamp" });
  const ringX = scrollX.interpolate({ inputRange: input, outputRange: [24, 0, -24], extrapolate: "clamp" });
  return (
    // Outer view owns the shadow, inner view owns the clipping: iOS drops shadows on overflow:hidden views.
    <Animated.View style={{ transform: [{ scale }] }}>
      <Tap onPress={() => router.push({ pathname: b.href, params: b.params } as never)} accessibilityLabel={`${b.tag}: ${b.title}`} style={[styles.shadow, { width }]}>
        <View style={styles.clip}>
          <LinearGradient colors={b.gradient.filter(Boolean) as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.rings, { transform: [{ translateX: ringX }] }]} pointerEvents="none"><Rings size={210} /></Animated.View>
          <Animated.View style={[styles.art, { transform: [{ translateX: artX }] }]} pointerEvents="none"><Float amplitude={5}>{Art()}</Float></Animated.View>
          <View style={styles.copy}>
            <View style={[styles.tag, { backgroundColor: b.tagBg }]}>
              <T v="label" style={{ color: b.tagFg, fontSize: 9.5 }}>{b.tag}</T>
            </View>
            <T v="title" numberOfLines={2} style={{ color: b.ink, fontSize: 22, lineHeight: 27 }}>{b.title}</T>
            {b.sub && <T v="small" numberOfLines={2} style={{ color: b.ink, opacity: 0.8 }}>{b.sub}</T>}
            <View style={[styles.cta, { backgroundColor: b.ctaBg }]}>
              <T v="caption" style={{ color: b.ctaFg, fontFamily: fonts.bold, fontSize: 12.5 }}>{b.cta}</T>
              <Ionicons name="arrow-forward" size={14} color={b.ctaFg} />
            </View>
          </View>
        </View>
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shadow: { height: HEIGHT, borderRadius: radius.xl, backgroundColor: colors.surface, ...shadow.float },
  clip: { flex: 1, borderRadius: radius.xl, overflow: "hidden", padding: 20, justifyContent: "center" },
  copy: { gap: 8, maxWidth: "66%", alignItems: "flex-start" },
  art: { position: "absolute", right: 0, bottom: 0 },
  rings: { position: "absolute", top: -70, right: -60 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  cta: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 34, borderRadius: radius.pill, marginTop: 2 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: -2 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.line },
  dotOn: { width: 20, backgroundColor: colors.gold },
});
