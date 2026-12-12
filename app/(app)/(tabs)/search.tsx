import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCirculars, useEvents, useResources } from "../../../src/api/hooks";
import { fmtShort } from "../../../src/lib/dates";
import { openUrl } from "../../../src/lib/open";
import { MODULES } from "../../../src/modules";
import { colors, fonts, radius, space } from "../../../src/theme";
import { Card, Empty, IconName, IconTile, T } from "../../../src/ui/primitives";

type Hit = { key: string; title: string; sub: string; icon: IconName; onPress: () => void };

export default function Search() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const circulars = useCirculars().data ?? [];
  const events = useEvents().data ?? [];
  const resources = useResources().data ?? [];

  const hits = useMemo<Hit[]>(() => {
    const n = q.trim().toLowerCase();
    if (!n) return [];
    const out: Hit[] = [];
    MODULES.filter((m) => `${m.label} ${m.keywords}`.toLowerCase().includes(n)).forEach((m) => out.push({ key: "m" + m.id, title: m.label, sub: "Section", icon: m.icon, onPress: () => router.push(m.href as never) }));
    circulars.filter((c) => `${c.title} ${c.summary}`.toLowerCase().includes(n)).forEach((c) => out.push({ key: "c" + c.id, title: c.title, sub: "Circular", icon: "megaphone-outline", onPress: () => router.push({ pathname: "/circulars/[id]", params: { id: c.id } }) }));
    events.filter((e) => e.title.toLowerCase().includes(n)).forEach((e) => out.push({ key: "e" + e.id, title: e.title, sub: `Event · ${fmtShort(e.date)}`, icon: "calendar-outline", onPress: () => router.push("/calendar") }));
    resources.filter((r) => `${r.title} ${r.subject}`.toLowerCase().includes(n)).forEach((r) => out.push({ key: "r" + r.id, title: r.title, sub: `Resource · ${r.subject}`, icon: "library-outline", onPress: () => openUrl(r.url) }));
    return out;
  }, [q, circulars, events, resources]);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: space.xl, paddingBottom: 130, gap: space.lg }}>
      <T v="display">Search</T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 54, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line }}>
        <Ionicons name="search" size={20} color={colors.gold} />
        <TextInput value={q} onChangeText={setQ} autoFocus={false} placeholder="Circulars, events, fees, resources…" placeholderTextColor={colors.inkFaint} accessibilityLabel="Search"
          style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, outlineStyle: "none" } as object} />
        {q.length > 0 && <Ionicons name="close-circle" size={20} color={colors.inkFaint} onPress={() => setQ("")} />}
      </View>
      {!q.trim() ? (
        <>
          <T v="label">JUMP TO</T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {MODULES.map((m) => (
              <Card key={m.id} onPress={() => router.push(m.href as never)} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, paddingRight: 16, borderRadius: radius.pill }}>
                <IconTile name={m.icon} tone={m.tone} size={34} /><T v="caption" style={{ color: colors.ink, fontFamily: fonts.bold, fontSize: 12.5 }}>{m.label}</T>
              </Card>
            ))}
          </View>
        </>
      ) : hits.length === 0 ? <Empty icon="search-outline" title="No results" hint={`Nothing matches “${q}”.`} /> : hits.map((h) => (
        <Card key={h.key} onPress={h.onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
          <IconTile name={h.icon} size={42} />
          <View style={{ flex: 1 }}><T v="heading" numberOfLines={1} style={{ fontSize: 14.5 }}>{h.title}</T><T v="small">{h.sub}</T></View>
          <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
        </Card>
      ))}
    </ScrollView>
  );
}
