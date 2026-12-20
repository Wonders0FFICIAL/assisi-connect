/** Fee maths. A student has a list of instalments and a list of receipts; what is paid, due or overdue is worked out from those. */
import { addDays, today } from "../../src/lib/dates";
import type { Fees, Installment } from "../../src/api/types";

export type PlanItem = { id: string; title: string; amount: number; dueDate: string };
export type Receipt = { id: string; date: string; amount: number; mode: string; ref: string };
export type FeeRecord = { plan: PlanItem[]; receipts: Receipt[] };

/** Receipts are applied to the instalments in order, oldest first. */
export function buildFees(rec: FeeRecord, now = today()): Fees {
  let pool = rec.receipts.reduce((a, r) => a + r.amount, 0);
  const soon = addDays(30, new Date(now + "T00:00:00"));
  const installments: Installment[] = rec.plan.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((p) => {
    const take = Math.min(pool, p.amount); pool -= take;
    const status: Installment["status"] = take >= p.amount ? "paid" : p.dueDate < now ? "overdue" : p.dueDate <= soon ? "due" : "upcoming";
    return { id: p.id, title: p.title, amount: p.amount, dueDate: p.dueDate, status };
  });
  const totalAnnual = rec.plan.reduce((a, p) => a + p.amount, 0);
  const paid = rec.receipts.reduce((a, r) => a + r.amount, 0);
  return { currency: "INR", totalAnnual, paid: Math.min(paid, totalAnnual), installments, receipts: rec.receipts.slice().sort((a, b) => b.date.localeCompare(a.date)) };
}

/** What the parent app reads is stored as plain Fees; the admin portal edits the plan and receipts behind it. */
export const emptyRecord = (): FeeRecord => ({ plan: [], receipts: [] });
export const toStored = (rec: FeeRecord) => ({ ...buildFees(rec), plan: rec.plan, receiptList: rec.receipts });
export function fromStored(d: unknown): FeeRecord {
  const x = d as { plan?: PlanItem[]; receiptList?: Receipt[]; installments?: Installment[]; receipts?: Receipt[] } | null;
  if (x?.plan) return { plan: x.plan, receipts: x.receiptList ?? [] };
  // older sample data had no plan; turn its instalments into one
  if (x?.installments) return { plan: x.installments.map((i) => ({ id: i.id, title: i.title, amount: i.amount, dueDate: i.dueDate })), receipts: x.receipts ?? [] };
  return emptyRecord();
}
