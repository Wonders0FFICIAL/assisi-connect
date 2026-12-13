import { useEffect } from "react";
import { useStudents } from "../api/hooks";
import { useSession } from "../store/session";

/**
 * Keeps the selected child valid whichever API adapter is active: if the selection disappears, fall back to the first child.
 * A parent with no children left has nothing to see, so they are signed out.
 */
export function SelectionSync() {
  const { data } = useStudents();
  const studentId = useSession((s) => s.studentId);
  const select = useSession((s) => s.selectStudent);
  const signOut = useSession((s) => s.signOut);
  useEffect(() => {
    if (!data) return;
    if (data.length === 0) { signOut(); return; }
    if (studentId && data.some((c) => c.id === studentId)) return;
    select(data[0].id);
  }, [data, studentId, select, signOut]);
  return null;
}
