import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LeaveRequest, Parent, Relation, Student } from "../api/types";

/** Everything that belongs to one parent account (kept per phone number on this device, mock mode only). */
type AccountData = {
  profile: { name: string; relation?: Relation };
  children: Student[];
  onboarded: boolean;
  studentId: string | null;
  read: string[];
  saved: string[];
  notifRead: string[];
  /** homework ticked off by the parent */
  hwDone: string[];
  /** Mock mode: leave requests are kept here so they survive a restart (a real backend stores them). */
  leaves: Record<string, LeaveRequest[]>;
};
const EMPTY_ACCOUNT: AccountData = { profile: { name: "" }, children: [], onboarded: false, studentId: null, read: [], saved: [], notifRead: [], hwDone: [], leaves: {} };
const pickAccount = (s: AccountData): AccountData => ({ profile: s.profile, children: s.children, onboarded: s.onboarded, studentId: s.studentId, read: s.read, saved: s.saved, notifRead: s.notifRead, hwDone: s.hwDone, leaves: s.leaves });

type Session = {
  /** Mock mode only: account data parked under the phone number after sign-out, restored on the next sign-in with the same number. */
  accounts: Record<string, AccountData>;
  token: string | null;
  parent: Parent | null;
  /** Saved on the device so signing out/in again doesn't repeat onboarding (a real backend returns these). */
  profile: { name: string; relation?: Relation };
  children: Student[];
  onboarded: boolean;
  studentId: string | null;
  notificationsOn: boolean;
  /** UI sound effects (device setting, not per account) */
  soundOn: boolean;
  /** circular ids */
  read: string[];
  saved: string[];
  /** notification ids the user has opened */
  notifRead: string[];
  hwDone: string[];
  leaves: Record<string, LeaveRequest[]>;
  hydrated: boolean;
  signIn: (token: string, parent: Parent) => void;
  signOut: () => void;
  setProfile: (p: { name: string; relation?: Relation }) => void;
  setChildren: (c: Student[]) => void;
  completeOnboarding: () => void;
  selectStudent: (id: string | null) => void;
  toggleSaved: (id: string) => void;
  markRead: (id: string) => void;
  markNotifRead: (ids: string[]) => void;
  toggleHomework: (id: string) => void;
  addLeave: (studentId: string, l: LeaveRequest) => void;
  setNotificationsOn: (v: boolean) => void;
  setSoundOn: (v: boolean) => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      accounts: {},
      token: null,
      parent: null,
      profile: { name: "" },
      children: [],
      onboarded: false,
      studentId: null,
      notificationsOn: true,
      soundOn: true,
      read: [],
      saved: [],
      notifRead: [],
      hwDone: [],
      leaves: {},
      hydrated: false,
      // Always start from a clean slate and restore only this number's own data, so one account can never see another's.
      signIn: (token, parent) => set((s) => {
        const acc = s.accounts[parent.phone] ?? EMPTY_ACCOUNT;
        return { ...acc, token, parent: { ...parent, name: acc.profile.name || parent.name, relation: acc.profile.relation ?? parent.relation } };
      }),
      signOut: () => set((s) => ({
        ...EMPTY_ACCOUNT,
        token: null,
        parent: null,
        accounts: s.parent ? { ...s.accounts, [s.parent.phone]: pickAccount(s) } : s.accounts,
      })),
      setProfile: (profile) => set((s) => ({ profile, parent: s.parent ? { ...s.parent, name: profile.name, relation: profile.relation } : s.parent })),
      setChildren: (children) => set((s) => ({ children, studentId: children.some((c) => c.id === s.studentId) ? s.studentId : (children[0]?.id ?? null) })),
      completeOnboarding: () => set({ onboarded: true }),
      selectStudent: (studentId) => set({ studentId }),
      toggleSaved: (id) => set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] })),
      markRead: (id) => set((s) => (s.read.includes(id) ? s : { read: [...s.read, id] })),
      markNotifRead: (ids) => set((s) => ({ notifRead: Array.from(new Set([...s.notifRead, ...ids])) })),
      toggleHomework: (id) => set((s) => ({ hwDone: s.hwDone.includes(id) ? s.hwDone.filter((x) => x !== id) : [...s.hwDone, id] })),
      addLeave: (studentId, l) => set((s) => ({ leaves: { ...s.leaves, [studentId]: [l, ...(s.leaves[studentId] ?? [])] } })),
      setNotificationsOn: (notificationsOn) => set({ notificationsOn }),
      setSoundOn: (soundOn) => set({ soundOn }),
    }),
    {
      name: "assisi-connect/session",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ accounts: s.accounts, token: s.token, parent: s.parent, profile: s.profile, children: s.children, onboarded: s.onboarded, studentId: s.studentId, notificationsOn: s.notificationsOn, soundOn: s.soundOn, read: s.read, saved: s.saved, notifRead: s.notifRead, hwDone: s.hwDone, leaves: s.leaves }),
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);
