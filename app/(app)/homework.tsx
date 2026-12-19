import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { useActiveStudent, useHomework } from "../../src/api/hooks";
import type { HomeworkItem } from "../../src/api/types";
import { daysFromToday, fmtShort } from "../../src/lib/dates";
import { openUrl } from "../../src/lib/open";
import { useSession } from "../../src/store/session";
import { colors, fonts, radius, Tone } from "../../src/theme";
import { Card, Chip, CountUp, Empty, IconTile, Pill, Pop, ProgressBar, Screen, SectionTitle, SkeletonList, Stagger, T, Tap } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const SUBJECT_TONE: Record<string, Tone> = { English: "plum", Mathematics: "sky", Physics: "terracotta", Chemistry: "gold", Biology: "sage", "Social Science": "gold", Hindi: "rose", Malayalam: "plum", "Computer Science": "sky" };
const FILTERS = ["To do", "Done", "All"] as const;

function bucket(due: string) {
  const n = daysFromToday(due);
  return n < 0 ? "Overdue" : n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : n <= 7 ? "This week" : "Later";
}
const ORDER = ["Overdue", "Due today", "Due tomorrow", "This week", "Later"];

/** A teacher's attached worksheet or PDF. */
function FileRow({ file }: { file?: HomeworkItem["attachment"] }) {
  if (!file) return null;
  return (
    <Tap onPress={() => openUrl(file.url)} accessibilityRole="link" accessibilityLabel={`Open ${file.name}`} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4, alignSelf: "flex-start" }}>
      <Ionicons name="attach-outline" size={16} color={colors.terracotta} />
      <T v="small" numberOfLines={1} style={{ fontSize: 13, color: colors.terracotta, fontFamily: fonts.bold, flexShrink: 1 }}>{file.name} · {file.size}</T>
    </Tap>
  );
}

export default function Homework() {
  const q = useHomework();
  const { student } = useActiveStudent();
  const done = useSession((s) => s.hwDone);
  const toggle = useSession((s) => s.toggleHomework);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("To do");

  const all = q.data ?? [];
  const tasks = all.filter((h) => h.kind !== "note");
  const notes = all.filter((h) => h.kind === "note");
  const doneCount = tasks.filter((h) => done.includes(h.id)).length;
  const left = tasks.length - doneCount;
  const dueSoon = tasks.filter((h) => !done.includes(h.id) && daysFromToday(h.due) <= 1).length;

  const groups = useMemo(() => {
    const list = tasks.filter((h) => (filter === "To do" ? !done.includes(h.id) : filter === "Done" ? done.includes(h.id) : true)).sort((a, b) => a.due.localeCompare(b.due));
    return ORDER.map((name) => ({ name, items: list.filter((h) => bucket(h.due) === name) })).filter((g) => g.items.length);
  }, [tasks, filter, done]);

  function tick(h: HomeworkItem) {
    toggle(h.id);
  }

  let idx = 0;
  return (
    <Screen state={q} title="Homework" subtitle={student ? `${student.name.split(" ")[0]} · Class ${student.grade}-${student.section}` : undefined} skeleton={<SkeletonList n={4} h={92} />}>
      <StudentSwitcher />
      <Card style={{ gap: 12, backgroundColor: colors.ink }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <View style={{ gap: 2 }}>
            <T v="label" style={{ color: "rgba(255,255,255,0.6)" }}>{left === 0 ? "ALL DONE" : "TO DO"}</T>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
              <CountUp value={left} v="display" style={{ color: colors.white, fontSize: 40, lineHeight: 46 }} />
              <T v="small" style={{ color: "rgba(255,255,255,0.7)" }}>{left === 1 ? "task" : "tasks"} left</T>
            </View>
          </View>
          {dueSoon > 0 && <Pill label={`${dueSoon} due soon`} tone="gold" solid />}
        </View>
        <ProgressBar value={tasks.length ? doneCount / tasks.length : 0} color={colors.goldBright} track="rgba(255,255,255,0.16)" height={8} />
        <T v="caption" style={{ color: "rgba(255,255,255,0.7)" }}>{doneCount} of {tasks.length} completed</T>
      </Card>

      <View style={{ flexDirection: "row", gap: 8 }}>{FILTERS.map((f) => <Chip key={f} label={f} active={f === filter} onPress={() => setFilter(f)} />)}</View>

      {groups.length === 0 ? (
        <Empty icon={filter === "To do" ? "happy-outline" : "book-outline"} title={filter === "To do" ? "Nothing pending" : "Nothing here yet"} hint={filter === "To do" ? "All homework is ticked off. Enjoy the evening!" : "Tick homework off from the To do list and it shows up here."} />
      ) : groups.map((g) => (
        <View key={g.name} style={{ gap: 10 }}>
          <SectionTitle title={`${g.name} · ${g.items.length}`} />
          {g.items.map((h) => {
            const isDone = done.includes(h.id);
            const tone = SUBJECT_TONE[h.subject] ?? "gold";
            return (
              <Stagger key={h.id} index={idx++}>
                <Card style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, opacity: isDone ? 0.72 : 1 }}>
                  <IconTile name={h.kind === "project" ? "construct-outline" : "book-outline"} tone={tone} size={44} />
                  <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                    <T v="label" style={{ fontSize: 9.5 }}>{h.subject.toUpperCase()}</T>
                    <T v="heading" style={{ fontSize: 14.5, textDecorationLine: isDone ? "line-through" : "none" }}>{h.title}</T>
                    {h.details ? <T v="small" style={{ fontSize: 13 }}>{h.details}</T> : null}
                    <FileRow file={h.attachment} />
                    <T v="caption" style={{ color: !isDone && daysFromToday(h.due) < 0 ? colors.terracotta : colors.inkFaint, fontFamily: fonts.bold, marginTop: 2 }}>Due {fmtShort(h.due)}</T>
                  </View>
                  <Tap onPress={() => tick(h)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: isDone }} accessibilityLabel={`${isDone ? "Mark not done" : "Mark done"}: ${h.title}`}
                    style={{ width: 30, height: 30, borderRadius: radius.pill, borderWidth: 2, borderColor: isDone ? colors.sage : colors.line, backgroundColor: isDone ? colors.sage : "transparent", alignItems: "center", justifyContent: "center" }}>
                    <Pop trigger={isDone}>{isDone && <Ionicons name="checkmark" size={18} color={colors.white} />}</Pop>
                  </Tap>
                </Card>
              </Stagger>
            );
          })}
        </View>
      ))}

      {notes.length > 0 && (
        <View style={{ gap: 10 }}>
          <SectionTitle title="From the class teacher" />
          {notes.map((n) => (
            <Card key={n.id} tone="alt" style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
              <IconTile name="chatbubble-ellipses-outline" tone="plum" size={40} />
              <View style={{ flex: 1, gap: 3 }}><T v="heading" style={{ fontSize: 14.5 }}>{n.title}</T><T v="small">{n.details}</T><FileRow file={n.attachment} /></View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
