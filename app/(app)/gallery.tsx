import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Image, Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useAlbums } from "../../src/api/hooks";
import type { Album } from "../../src/api/types";
import { fmtShort } from "../../src/lib/dates";
import { colors, radius } from "../../src/theme";
import { Empty, Screen, SkeletonList, T, Tap } from "../../src/ui/primitives";

const hasPhotos = (a: Album) => !!a.photos && a.photos.length > 0;

function Cover({ a, h }: { a: Album; h: number }) {
  if (hasPhotos(a)) return <Image source={{ uri: a.photos![0].url }} style={{ height: h, borderRadius: radius.lg, backgroundColor: colors.line }} resizeMode="cover" />;
  return (
    <LinearGradient colors={a.hue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: h, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name="images" size={h * 0.32} color="rgba(255,255,255,0.75)" />
    </LinearGradient>
  );
}

/** Full-screen photo viewer: swipe sideways, tap the cross to close. */
function Viewer({ photos, start, onClose }: { photos: { url: string }[]; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [i, setI] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: start * width, y: 0 }} onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}>
          {photos.map((p) => <Image key={p.url} source={{ uri: p.url }} style={{ width, height }} resizeMode="contain" />)}
        </ScrollView>
        <Pressable onPress={onClose} accessibilityLabel="Close" hitSlop={12} style={{ position: "absolute", top: 48, right: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>
        <View style={{ position: "absolute", bottom: 40, alignSelf: "center", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: "rgba(0,0,0,0.55)" }}>
          <T v="caption" style={{ color: "#fff" }}>{i + 1} of {photos.length}</T>
        </View>
      </View>
    </Modal>
  );
}

export default function Gallery() {
  const q = useAlbums();
  const { data, isLoading } = q;
  const [open, setOpen] = useState<Album | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  if (open) {
    const real = hasPhotos(open);
    return (
      <Screen state={q} title={open.title} subtitle={`${open.count} photos · ${fmtShort(open.date)}`}>
        <Tap onPress={() => setOpen(null)} style={{ alignSelf: "flex-start" }}><T v="caption" style={{ color: colors.goldDeep, fontSize: 13 }}>← All albums</T></Tap>
        {real ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {open.photos!.map((p, i) => (
              <Tap key={p.url} onPress={() => setViewing(i)} accessibilityLabel={`Photo ${i + 1}`} style={{ width: "31.8%", aspectRatio: 1 }}>
                <Image source={{ uri: p.url }} style={{ flex: 1, borderRadius: 14, backgroundColor: colors.line }} resizeMode="cover" />
              </Tap>
            ))}
          </View>
        ) : <Empty icon="images-outline" title="No photos yet" hint="Photos from this event will appear here." />}
        {viewing !== null && real && <Viewer photos={open.photos!} start={viewing} onClose={() => setViewing(null)} />}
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
