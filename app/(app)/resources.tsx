import { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useResources } from "../../src/api/hooks";
import { openUrl } from "../../src/lib/open";
import { Card, Chip, Empty, IconName, IconTile, Screen, SkeletonList, T } from "../../src/ui/primitives";
import { Tone } from "../../src/theme";

const KIND: Record<string, { icon: IconName; tone: Tone }> = {
  pdf: { icon: "document-text-outline", tone: "terracotta" },
  doc: { icon: "document-outline", tone: "sky" },
  link: { icon: "link-outline", tone: "sage" },
  video: { icon: "play-circle-outline", tone: "plum" },
};

export default function Resources() {
  const q = useResources();
  const { data, isLoading } = q;
  const [subject, setSubject] = useState("All");
  const subjects = useMemo(() => ["All", ...Array.from(new Set((data ?? []).map((r) => r.subject)))], [data]);
  const items = (data ?? []).filter((r) => subject === "All" || r.subject === subject);

  return (
    <Screen state={q} title="Resources" subtitle="Study material & documents">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {subjects.map((s) => <Chip key={s} label={s} active={s === subject} onPress={() => setSubject(s)} />)}
      </ScrollView>
      {isLoading ? <SkeletonList n={4} h={72} /> : items.length === 0 ? <Empty icon="library-outline" title="Nothing here yet" /> : items.map((r) => (
        <Card key={r.id} onPress={() => openUrl(r.url)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
          <IconTile name={KIND[r.kind].icon} tone={KIND[r.kind].tone} size={46} />
          <View style={{ flex: 1 }}><T v="heading" numberOfLines={2} style={{ fontSize: 14.5 }}>{r.title}</T><T v="small">{r.subject}{r.size ? ` · ${r.size}` : ""}</T></View>
        </Card>
      ))}
    </Screen>
  );
}
