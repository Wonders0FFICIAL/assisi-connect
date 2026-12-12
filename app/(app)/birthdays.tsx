import { View } from "react-native";
import { useBirthdays } from "../../src/api/hooks";
import { parse, relative, today } from "../../src/lib/dates";
import { colors, tones } from "../../src/theme";
import { Card, Empty, Screen, SectionTitle, Skeleton, T } from "../../src/ui/primitives";

export default function Birthdays() {
  const q = useBirthdays();
  const { data, isLoading } = q;
  const todays = (data ?? []).filter((b) => b.date === today());
  const later = (data ?? []).filter((b) => b.date !== today()).sort((a, b) => a.date.localeCompare(b.date));
  const initials = (n: string) => n.split(" ").map((x) => x[0]).join("");

  return (
    <Screen state={q} title="Birthdays">
      {isLoading ? <Skeleton h={120} /> : !data?.length ? <Empty icon="gift-outline" title="No birthdays soon" /> : (
        <>
          {todays.length > 0 && (
            <>
              <SectionTitle title="Today 🎉" />
              {todays.map((b) => (
                <Card key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: tones.plum.bg }}>
                  <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: colors.plum, alignItems: "center", justifyContent: "center" }}><T v="title" style={{ color: colors.white, fontSize: 20 }}>{initials(b.name)}</T></View>
                  <View style={{ flex: 1 }}><T v="heading">{b.name}</T><T v="small">Class {b.grade} · Happy birthday!</T></View>
                  <T style={{ fontSize: 26 }}>🎂</T>
                </Card>
              ))}
            </>
          )}
          <SectionTitle title="Coming up" />
          {later.map((b) => (
            <Card key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 12 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: tones.gold.bg, alignItems: "center", justifyContent: "center" }}><T v="heading" style={{ color: colors.goldDeep }}>{initials(b.name)}</T></View>
              <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>{b.name}</T><T v="small">Class {b.grade}</T></View>
              <T v="caption">{relative(b.date)} · {parse(b.date).getDate()}</T>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
