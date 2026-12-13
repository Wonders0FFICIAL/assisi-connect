import { useEffect } from "react";
import { useStudents } from "../api/hooks";
import { useSession } from "../store/session";

/** Keeps the selected child valid whichever API adapter is active: if the selection disappears, fall back to the first child (or none). */
export function SelectionSync() {
  const { data } = useStudents();
  const studentId = useSession((s) => s.studentId);
  const select = useSession((s) => s.selectStudent);
  useEffect(() => {
    if (!data) return;
    if (studentId && data.some((c) => c.id === studentId)) return;
    const next = data[0]?.id ?? null;
    if (next !== studentId) select(next);
  }, [data, studentId, select]);
  return null;
}
