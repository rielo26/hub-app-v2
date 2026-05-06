import { create } from "zustand";

export type AuthUser = {
  id: string;
  email: string;
  role: "owner" | "editor" | "viewer";
};

type AuthState = {
  clearUser: () => void;
  setUser: (user: AuthUser) => void;
  user: AuthUser | null;
};

export const useAuthStore = create<AuthState>((set) => ({
  clearUser: () => set({ user: null }),
  setUser: (user) => set({ user }),
  user: null
}));
