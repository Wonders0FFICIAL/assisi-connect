import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useCirculars } from "../../../src/api/hooks";
import { useSession } from "../../../src/store/session";
import { colors, fonts, radius } from "../../../src/theme";
import { Chip, Empty, Screen, Skeleton, T } from "../../../src/ui/primitives";
import { CircularCard } from "../../../src/ui/CircularCard";

const FILTERS = ["All", "Important", "Unread", "Saved"] as const;

export default function Circulars() {
  const cq = useCirculars();
  const { data, isLoading } = cq;
  const { read, saved } = useSession();
  const params = useLocalSearchParams<{ filter?: string }>();
  const fromParam = FILTERS.find((f) => f === params.filter);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(fromParam ?? "All");
  useEffect(() => { if (fromParam) setFilter(fromParam); }, [fromParam]);
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? [])
      .filter((c) => (filter === "Important" ? c.important : filter === "Unread" ? !read.includes(c.id) : filter === "Saved" ? saved.includes(c.id) : true))
      .filter((c) => !needle || `${c.title} ${c.summary}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date));
  }, [data, filter, q, read, saved]);

  return (
    <Screen state={cq} title="Circulars" subtitle={data ? `${data.length} notices` : undefined}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 48, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
        <Ionicons name="search" size={18} color={colors.inkFaint} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search circulars" placeholderTextColor={colors.inkFaint} accessibilityLabel="Search circulars"
          style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink, outlineStyle: "none" } as object} />
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {FILTERS.map((f) => <Chip key={f} label={f} active={f === filter} onPress={() => setFilter(f)} />)}
      </View>
      {isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} h={112} />) : items.length === 0 ? <Empty icon={filter === "Saved" ? "bookmark-outline" : "megaphone-outline"} title={filter === "Saved" ? "No saved circulars" : "Nothing here"} hint={filter === "Saved" ? "Tap the bookmark on a circular to keep it here." : "No circulars match this filter."} /> : items.map((c) => <CircularCard key={c.id} c={c} />)}
      <T v="caption" style={{ textAlign: "center", color: colors.inkFaint }}> </T>
    </Screen>
  );
}
