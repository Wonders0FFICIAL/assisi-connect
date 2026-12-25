import { router } from "expo-router";
import { View } from "react-native";
import { useNotifications } from "../../src/api/hooks";
import { timeAgo } from "../../src/lib/dates";
import { useSession } from "../../src/store/session";
import { colors, Tone } from "../../src/theme";
import { Card, Empty, IconName, IconTile, Screen, SkeletonList, T, Tap } from "../../src/ui/primitives";

const KIND: Record<string, { icon: IconName; tone: Tone }> = {
  circular: { icon: "megaphone-outline", tone: "gold" },
  fees: { icon: "receipt-outline", tone: "gold" },
  exam: { icon: "document-text-outline", tone: "terracotta" },
  transport: { icon: "bus-outline", tone: "terracotta" },
  general: { icon: "notifications-outline", tone: "sky" },
};

export default function Notifications() {
  const q = useNotifications();
  const { data, isLoading } = q;
  const { notifRead, markNotifRead } = useSession();
  const isUnread = (n: { id: string; read: boolean }) => !n.read && !notifRead.includes(n.id);
  const unread = (data ?? []).filter(isUnread);
  return (
    <Screen state={q} title="Notifications" right={unread.length > 0 ? <Tap onPress={() => markNotifRead(unread.map((n) => n.id))} hitSlop={8}><T v="caption" style={{ color: colors.goldDeep, fontSize: 12.5 }}>Mark all read</T></Tap> : undefined}>
      {isLoading ? <SkeletonList n={4} h={76} /> : !data?.length ? <Empty icon="notifications-off-outline" title="You’re all caught up" /> : data.map((n) => (
        <Card key={n.id} onPress={() => { markNotifRead([n.id]); if (n.href) router.push((n.href === "/exams" ? "/calendar" : n.href) as never); /* old notices may still point at the removed Exams screen */ }} style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <IconTile name={KIND[n.kind].icon} tone={KIND[n.kind].tone} size={46} />
          <View style={{ flex: 1 }}>
            <T v="heading" style={{ fontSize: 14.5 }}>{n.title}</T>
            <T v="small" numberOfLines={2}>{n.body}</T>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <T v="caption">{timeAgo(n.at)}</T>
            {isUnread(n) && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.terracotta }} />}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
