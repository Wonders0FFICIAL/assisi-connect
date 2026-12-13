import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useCircular } from "../../../src/api/hooks";
import { fmt } from "../../../src/lib/dates";
import { openUrl, shareText } from "../../../src/lib/open";
import { play } from "../../../src/lib/sound";
import { useSession } from "../../../src/store/session";
import { colors, fonts, radius } from "../../../src/theme";
import { CATEGORY } from "../../../src/ui/CircularCard";
import { Button, Card, Empty, IconTile, Pill, Pop, Screen, Skeleton, T, Tap } from "../../../src/ui/primitives";

export default function CircularDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useCircular(id);
  const { data: c, isLoading } = q;
  const { saved, toggleSaved, markRead } = useSession();
  useEffect(() => { if (c) markRead(c.id); }, [c, markRead]);

  const isSaved = !!c && saved.includes(c.id);
  const right = c && (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Tap onPress={() => { play("pop"); toggleSaved(c.id); }} accessibilityLabel={isSaved ? "Remove bookmark" : "Bookmark"} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
        <Pop trigger={isSaved}><Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={19} color={colors.gold} /></Pop>
      </Tap>
      <Tap onPress={() => shareText(`${c.title}\n\n${c.summary}`, c.title)} accessibilityLabel="Share" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="share-outline" size={19} color={colors.ink} />
      </Tap>
    </View>
  );

  return (
    <Screen state={q} title="Circular" right={right}>
      {isLoading ? <Skeleton h={300} /> : !c ? <Empty title="Circular not found" hint="It may have been removed." /> : (
        <>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {c.important && <Pill label="IMPORTANT" tone="terracotta" dot />}
            <Pill label={c.category.toUpperCase()} tone={CATEGORY[c.category].tone} />
            <T v="caption" style={{ marginLeft: "auto" }}>{fmt(c.date)}</T>
          </View>
          <T v="display">{c.title}</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <IconTile name="person-outline" size={36} tone="gold" />
            <View><T v="caption">Posted by</T><T v="heading" style={{ fontSize: 14 }}>{c.postedBy}</T></View>
          </View>
          <Card style={{ gap: 12 }}>
            {c.body.map((p, i) => (
              <T key={i} style={[{ lineHeight: 23, fontSize: 14.5 }, (i === 0 || /^Regards/.test(p)) && { fontFamily: fonts.bold }]}>{p}</T>
            ))}
          </Card>
          {c.attachment && (
            <>
              <T v="label">ATTACHMENT</T>
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
                <IconTile name="document-attach-outline" tone="terracotta" size={46} />
                <View style={{ flex: 1 }}><T v="heading" numberOfLines={1} style={{ fontSize: 14 }}>{c.attachment.name}</T><T v="small">PDF · {c.attachment.size}</T></View>
              </Card>
              <Button label="Open PDF" icon="eye-outline" onPress={() => openUrl(c.attachment!.url)} />
              <Button label="Download" icon="download-outline" variant="outline" onPress={() => openUrl(c.attachment!.url)} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}
