import { useQuery } from "@tanstack/react-query";
import { api } from ".";
import { useSession } from "../store/session";

const STALE = 60_000;

export const useStudents = () => useQuery({ queryKey: ["students"], queryFn: api.students, staleTime: STALE });
export const useCirculars = () => useQuery({ queryKey: ["circulars"], queryFn: api.circulars, staleTime: STALE });
export const useCircular = (id: string) => useQuery({ queryKey: ["circular", id], queryFn: () => api.circular(id), staleTime: STALE });
export const useAlerts = () => useQuery({ queryKey: ["alerts"], queryFn: api.alerts, staleTime: 30_000, refetchInterval: 60_000 });
export const useEvents = () => useQuery({ queryKey: ["events"], queryFn: api.events, staleTime: STALE });
export const useAlbums = () => useQuery({ queryKey: ["albums"], queryFn: api.albums, staleTime: STALE });
export const useTeachers = () => useQuery({ queryKey: ["teachers"], queryFn: api.teachers, staleTime: STALE * 30 });
export const useResources = () => useQuery({ queryKey: ["resources"], queryFn: api.resources, staleTime: STALE });
export const useSchoolInfo = () => useQuery({ queryKey: ["school"], queryFn: api.schoolInfo, staleTime: STALE * 30 });
export const useNotifications = () => useQuery({ queryKey: ["notifications"], queryFn: api.notifications, staleTime: STALE });

/** The currently selected child (falls back to the first). */
export function useActiveStudent() {
  const q = useStudents();
  const id = useSession((s) => s.studentId);
  const student = q.data?.find((s) => s.id === id) ?? q.data?.[0];
  return { student, students: q.data ?? [], isLoading: q.isLoading };
}

function perChild<T>(key: string, fn: (id: string) => Promise<T>) {
  return () => {
    const { student } = useActiveStudent();
    return useQuery({ queryKey: [key, student?.id], queryFn: () => fn(student!.id), enabled: !!student, staleTime: STALE });
  };
}
export const usePerformance = perChild("performance", api.performance);
export const useExams = perChild("exams", api.exams);
export const useTimetable = perChild("timetable", api.timetable);
export const useMeetings = perChild("meetings", api.meetings);
export const useGatePasses = perChild("gatepasses", api.gatePasses);
export const useConsents = perChild("consents", api.consents);
export const useTransport = perChild("transport", api.transport);
export const useFees = perChild("fees", api.fees);
export const useHomework = perChild("homework", api.homework);
export const useLeaves = perChild("leaves", api.leaves);
export const useBirthdays = perChild("birthdays", api.birthdays);
