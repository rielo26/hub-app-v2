import type { ReactNode } from "react";

import { useAuthStore } from "../../../store";
import { AppHeader } from "./AppHeader";
import { AppSubnav } from "./AppSubnav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const user = useAuthStore((state) => state.user);
  return (
    <div className="hub-app">
      <AppHeader user={user?.email} />
      <AppSubnav />
      <main className="hub-page">{children}</main>
    </div>
  );
}
