import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Parent, Relation, Student } from "../api/types";

type Session = {
  token: string | null;
  parent: Parent | null;
  /** Saved on the device so signing out/in again doesn't repeat onboarding (a real backend returns these). */
  profile: { name: string; relation?: Relation };
  children: Student[];
  onboarded: boolean;
  studentId: string | null;
  notificationsOn: boolean;
  /** circular ids */
  read: string[];
  saved: string[];
  /** notification ids the user has opened */
  notifRead: string[];
  hydrated: boolean;
  signIn: (token: string, parent: Parent) => void;
  signOut: () => void;
  setProfile: (p: { name: string; relation?: Relation }) => void;
  setChildren: (c: Student[]) => void;
  completeOnboarding: () => void;
  selectStudent: (id: string) => void;
  toggleSaved: (id: string) => void;
  markRead: (id: string) => void;
  markNotifRead: (ids: string[]) => void;
  setNotificationsOn: (v: boolean) => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      token: null,
      parent: null,
      profile: { name: "" },
      children: [],
      onboarded: false,
      studentId: null,
      notificationsOn: true,
      read: [],
      saved: [],
      notifRead: [],
      hydrated: false,
      signIn: (token, parent) => set((s) => ({ token, parent: { ...parent, name: s.profile.name || parent.name, relation: s.profile.relation ?? parent.relation } })),
      signOut: () => set({ token: null, parent: null }),
      setProfile: (profile) => set((s) => ({ profile, parent: s.parent ? { ...s.parent, name: profile.name, relation: profile.relation } : s.parent })),
      setChildren: (children) => set((s) => ({ children, studentId: children.some((c) => c.id === s.studentId) ? s.studentId : (children[0]?.id ?? null) })),
      completeOnboarding: () => set({ onboarded: true }),
      selectStudent: (studentId) => set({ studentId }),
      toggleSaved: (id) => set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] })),
      markRead: (id) => set((s) => (s.read.includes(id) ? s : { read: [...s.read, id] })),
      markNotifRead: (ids) => set((s) => ({ notifRead: Array.from(new Set([...s.notifRead, ...ids])) })),
      setNotificationsOn: (notificationsOn) => set({ notificationsOn }),
    }),
    {
      name: "assisi-connect/session",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ token: s.token, parent: s.parent, profile: s.profile, children: s.children, onboarded: s.onboarded, studentId: s.studentId, notificationsOn: s.notificationsOn, read: s.read, saved: s.saved, notifRead: s.notifRead }),
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);
