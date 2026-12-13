import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { View } from "react-native";
import { useAlbums } from "../../src/api/hooks";
import type { Album } from "../../src/api/types";
import { fmtShort } from "../../src/lib/dates";
import { colors, radius } from "../../src/theme";
import { Empty, Screen, SkeletonList, T, Tap } from "../../src/ui/primitives";

function Cover({ a, h }: { a: Album; h: number }) {
  return (
    <LinearGradient colors={a.hue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: h, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name="images" size={h * 0.32} color="rgba(255,255,255,0.75)" />
    </LinearGradient>
  );
}

/** Photos come from the backend later (album.photos[]); until then each album shows tinted placeholders. */
export default function Gallery() {
  const q = useAlbums();
  const { data, isLoading } = q;
  const [open, setOpen] = useState<Album | null>(null);

  if (open) {
    return (
      <Screen state={q} title={open.title} subtitle={`${open.count} photos · ${fmtShort(open.date)}`}>
        <Tap onPress={() => setOpen(null)} style={{ alignSelf: "flex-start" }}><T v="caption" style={{ color: colors.goldDeep, fontSize: 13 }}>← All albums</T></Tap>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {Array.from({ length: Math.min(open.count, 18) }, (_, i) => (
            <View key={i} style={{ width: "31.8%", aspectRatio: 1 }}>
              <LinearGradient colors={i % 2 ? open.hue : [open.hue[1], open.hue[0]]} style={{ flex: 1, borderRadius: 14, opacity: 0.55 + ((i * 37) % 45) / 100 }} />
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Gallery" subtitle="School moments">
      {isLoading ? <SkeletonList n={2} h={180} /> : !data?.length ? <Empty icon="images-outline" title="No albums yet" /> : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {data.map((a, i) => (
            <Tap key={a.id} onPress={() => setOpen(a)} accessibilityLabel={`${a.title}, ${a.count} photos`} style={{ width: "48%" }}>
              <Cover a={a} h={i % 3 === 0 ? 170 : 130} />
              <T v="heading" numberOfLines={1} style={{ fontSize: 14, marginTop: 8 }}>{a.title}</T>
              <T v="small">{a.count} photos · {fmtShort(a.date)}</T>
            </Tap>
          ))}
        </View>
      )}
    </Screen>
  );
}
