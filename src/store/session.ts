import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LeaveRequest, Parent, Student } from "../api/types";

/** Everything that belongs to one parent account (kept per phone number on this device, mock mode only). */
type AccountData = {
  children: Student[];
  studentId: string | null;
  read: string[];
  saved: string[];
  notifRead: string[];
  /** homework ticked off by the parent */
  hwDone: string[];
  /** Mock mode: leave requests are kept here so they survive a restart (a real backend stores them). */
  leaves: Record<string, LeaveRequest[]>;
};
const EMPTY_ACCOUNT: AccountData = { children: [], studentId: null, read: [], saved: [], notifRead: [], hwDone: [], leaves: {} };
const pickAccount = (s: AccountData): AccountData => ({ children: s.children, studentId: s.studentId, read: s.read, saved: s.saved, notifRead: s.notifRead, hwDone: s.hwDone, leaves: s.leaves });

type Session = {
  /** Mock mode only: account data parked under the phone number after sign-out, restored on the next sign-in with the same number. */
  accounts: Record<string, AccountData>;
  token: string | null;
  parent: Parent | null;
  children: Student[];
  studentId: string | null;
  notificationsOn: boolean;
  /** circular ids */
  read: string[];
  saved: string[];
  /** notification ids the user has opened */
  notifRead: string[];
  hwDone: string[];
  leaves: Record<string, LeaveRequest[]>;
  hydrated: boolean;
  /** `students` come from the school database at login; `admissionNo` is the one the parent signed in with. */
  signIn: (token: string, parent: Parent, students: Student[], admissionNo: string) => void;
  signOut: () => void;
  setChildren: (c: Student[]) => void;
  selectStudent: (id: string | null) => void;
  toggleSaved: (id: string) => void;
  markRead: (id: string) => void;
  markNotifRead: (ids: string[]) => void;
  toggleHomework: (id: string) => void;
  addLeave: (studentId: string, l: LeaveRequest) => void;
  setNotificationsOn: (v: boolean) => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      accounts: {},
      token: null,
      parent: null,
      children: [],
      studentId: null,
      notificationsOn: true,
      read: [],
      saved: [],
      notifRead: [],
      hwDone: [],
      leaves: {},
      hydrated: false,
      // Start from a clean slate and restore only this number's own data, so one account can never see another's.
      signIn: (token, parent, students, admissionNo) => set((s) => {
        const acc = s.accounts[parent.phone] ?? EMPTY_ACCOUNT;
        let children = acc.children.length ? acc.children : students;
        const login = students.find((c) => c.admissionNo === admissionNo);
        if (login && !children.some((c) => c.id === login.id)) children = [...children, login];
        const studentId = children.some((c) => c.id === acc.studentId) ? acc.studentId : (children[0]?.id ?? null);
        return { ...acc, children, studentId, token, parent };
      }),
      signOut: () => set((s) => ({
        ...EMPTY_ACCOUNT,
        token: null,
        parent: null,
        accounts: s.parent ? { ...s.accounts, [s.parent.phone]: pickAccount(s) } : s.accounts,
      })),
      setChildren: (children) => set((s) => ({ children, studentId: children.some((c) => c.id === s.studentId) ? s.studentId : (children[0]?.id ?? null) })),
      selectStudent: (studentId) => set({ studentId }),
      toggleSaved: (id) => set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] })),
      markRead: (id) => set((s) => (s.read.includes(id) ? s : { read: [...s.read, id] })),
      markNotifRead: (ids) => set((s) => ({ notifRead: Array.from(new Set([...s.notifRead, ...ids])) })),
      toggleHomework: (id) => set((s) => ({ hwDone: s.hwDone.includes(id) ? s.hwDone.filter((x) => x !== id) : [...s.hwDone, id] })),
      addLeave: (studentId, l) => set((s) => ({ leaves: { ...s.leaves, [studentId]: [l, ...(s.leaves[studentId] ?? [])] } })),
      setNotificationsOn: (notificationsOn) => set({ notificationsOn }),
    }),
    {
      name: "assisi-connect/session",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ accounts: s.accounts, token: s.token, parent: s.parent, children: s.children, studentId: s.studentId, notificationsOn: s.notificationsOn, read: s.read, saved: s.saved, notifRead: s.notifRead, hwDone: s.hwDone, leaves: s.leaves }),
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);
