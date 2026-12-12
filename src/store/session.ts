import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Parent } from "../api/types";

type Session = {
  token: string | null;
  parent: Parent | null;
  studentId: string | null;
  notificationsOn: boolean;
  /** circular ids */
  read: string[];
  saved: string[];
  hydrated: boolean;
  signIn: (token: string, parent: Parent) => void;
  signOut: () => void;
  selectStudent: (id: string) => void;
  toggleSaved: (id: string) => void;
  markRead: (id: string) => void;
  setNotificationsOn: (v: boolean) => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      token: null,
      parent: null,
      studentId: null,
      notificationsOn: true,
      read: [],
      saved: [],
      hydrated: false,
      signIn: (token, parent) => set({ token, parent }),
      signOut: () => set({ token: null, parent: null, studentId: null }),
      selectStudent: (studentId) => set({ studentId }),
      toggleSaved: (id) => set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] })),
      markRead: (id) => set((s) => (s.read.includes(id) ? s : { read: [...s.read, id] })),
      setNotificationsOn: (notificationsOn) => set({ notificationsOn }),
    }),
    {
      name: "assisi-connect/session",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ token: s.token, parent: s.parent, studentId: s.studentId, notificationsOn: s.notificationsOn, read: s.read, saved: s.saved }),
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);
