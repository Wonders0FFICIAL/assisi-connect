import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { useActiveStudent, useFees } from "../../src/api/hooks";
import { daysFromToday, fmt, fmtShort, inr } from "../../src/lib/dates";
import { shareReceipt } from "../../src/lib/receipt";
import { colors, Tone } from "../../src/theme";
import { Button, Card, Empty, IconTile, Pill, ProgressBar, Screen, SectionTitle, SkeletonList, T } from "../../src/ui/primitives";
import { StudentSwitcher } from "../../src/ui/StudentSwitcher";

const STATUS: Record<string, { tone: Tone; label: string }> = {
  paid: { tone: "sage", label: "PAID" }, due: { tone: "gold", label: "DUE" }, overdue: { tone: "terracotta", label: "OVERDUE" }, upcoming: { tone: "sky", label: "UPCOMING" },
};

export default function Fees() {
  const q = useFees();
  const { data, isLoading } = q;
  const { student } = useActiveStudent();
  const [busyId, setBusyId] = useState<string | null>(null);
  async function download(r: NonNullable<typeof data>["receipts"][number]) {
    if (!student || busyId) return;
    setBusyId(r.id);
    try { await shareReceipt(r, student); }
    catch { Alert.alert("Couldn’t create the receipt", "Please try again in a moment."); }
    finally { setBusyId(null); }
  }
  const due = data?.installments.find((i) => i.status === "due" || i.status === "overdue");

  function pay() {
    const msg = "Online payment will be enabled once the school’s payment gateway is connected.";
    if (Platform.OS === "web") (globalThis as { alert?: (m: string) => void }).alert?.(msg);
    else Alert.alert("Coming soon", msg);
  }

  return (
    <Screen state={q} title="Fees">
      <StudentSwitcher />
      {isLoading || !data ? <SkeletonList n={3} h={96} /> : data.installments.length === 0 ? <Empty icon="wallet-outline" title="No fees added yet" hint="The school office has not added the fee schedule for this class. It will appear here once it is added." /> : (
        <>
          <Card style={{ gap: 14, backgroundColor: colors.ink }}>
            <T v="label" style={{ color: "rgba(255,255,255,0.6)" }}>{due ? "NEXT PAYMENT" : "ALL CLEAR"}</T>
            <T v="display" style={{ color: colors.white, fontSize: 38, lineHeight: 44 }}>{due ? inr(due.amount) : inr(0)}</T>
            {due && <T v="small" style={{ color: "rgba(255,255,255,0.75)" }}>{due.title} · due {fmt(due.dueDate)} · {daysFromToday(due.dueDate) >= 0 ? `in ${daysFromToday(due.dueDate)} days` : `${-daysFromToday(due.dueDate)} days late`}</T>}
            <ProgressBar value={data.paid / data.totalAnnual} color={colors.goldBright} track="rgba(255,255,255,0.16)" height={10} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <T v="caption" style={{ color: "rgba(255,255,255,0.7)" }}>Paid {inr(data.paid)}</T>
              <T v="caption" style={{ color: "rgba(255,255,255,0.7)" }}>Yearly {inr(data.totalAnnual)}</T>
            </View>
            {due && <Button label={`Pay ${inr(due.amount)}`} icon="card-outline" onPress={pay} />}
          </Card>

          <SectionTitle title="Instalments" />
          {data.installments.map((i) => (
            <Card key={i.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
              <IconTile name={i.status === "paid" ? "checkmark-done" : "time-outline"} tone={STATUS[i.status].tone} size={44} />
              <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>{i.title}</T><T v="small">Due {fmtShort(i.dueDate)}</T></View>
              <View style={{ alignItems: "flex-end", gap: 4 }}><T v="heading" style={{ fontSize: 15 }}>{inr(i.amount)}</T><Pill label={STATUS[i.status].label} tone={STATUS[i.status].tone} /></View>
            </Card>
          ))}

          <SectionTitle title="Receipts" />
          {data.receipts.length === 0 && <T v="small">No payments yet. Receipts appear here once the school office records your payment.</T>}
          {data.receipts.map((r) => (
            <Card key={r.id} onPress={() => download(r)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
              <IconTile name="receipt-outline" tone="gold" size={44} />
              <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 14.5 }}>{r.ref}</T><T v="small">{fmt(r.date)} · {r.mode}</T></View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <T v="heading" style={{ fontSize: 15 }}>{inr(r.amount)}</T>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Ionicons name={busyId === r.id ? "hourglass-outline" : "download-outline"} size={13} color={colors.goldDeep} />
                  <T v="caption" style={{ color: colors.goldDeep, fontFamily: "Manrope_700Bold" }}>{busyId === r.id ? "Preparing…" : "PDF"}</T>
                </View>
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
