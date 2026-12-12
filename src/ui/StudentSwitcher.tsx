import { ScrollView, StyleSheet, View } from "react-native";
import { useActiveStudent } from "../api/hooks";
import { useSession } from "../store/session";
import { colors, fonts, radius } from "../theme";
import { T, Tap } from "./primitives";

const AVATAR = ["#E8A23A", "#6E9A5F", "#5C8DC4", "#A8689C"];

/** Pill switcher for parents with more than one child. Hidden for a single child, shown as a label instead. */
export function StudentSwitcher() {
  const { student, students } = useActiveStudent();
  const select = useSession((s) => s.selectStudent);
  if (!student) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {students.map((s, i) => {
        const on = s.id === student.id;
        return (
          <Tap key={s.id} onPress={() => select(s.id)} accessibilityState={{ selected: on }} style={[styles.pill, on && styles.on]}>
            <View style={[styles.avatar, { backgroundColor: AVATAR[i % AVATAR.length] }]}>
              <T v="caption" style={{ color: colors.white, fontFamily: fonts.extrabold }}>{s.name[0]}</T>
            </View>
            <View>
              <T v="caption" style={{ color: on ? colors.white : colors.ink, fontFamily: fonts.bold, fontSize: 13 }}>{s.name.split(" ")[0]}</T>
              <T v="caption" style={{ color: on ? "rgba(255,255,255,0.75)" : colors.inkSoft, fontSize: 10.5 }}>Grade {s.grade}-{s.section}</T>
            </View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, paddingLeft: 6, paddingRight: 16, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  on: { backgroundColor: colors.ink, borderColor: colors.ink },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
});
