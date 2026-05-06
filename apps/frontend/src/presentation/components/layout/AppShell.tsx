import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

import { useAuthStore } from "../../../store";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const user = useAuthStore((state) => state.user);

  return (
    <>
      <header role="banner" className="fr-header">
        <div className="fr-header__body">
          <div className="fr-container">
            <div className="fr-header__body-row">
              <div className="fr-header__brand fr-enlarge-link">
                <div className="fr-header__brand-top">
                  <div className="fr-header__logo">
                    <p className="fr-logo">
                      Republique
                      <br />
                      Francaise
                    </p>
                  </div>
                </div>
                <div className="fr-header__service">
                  <p className="fr-header__service-title">HUB App v2</p>
                  <p className="fr-header__service-tagline">
                    Cartographie du Systeme d'Information
                  </p>
                </div>
              </div>
              <div className="hub-user-menu">
                {user ? <span className="hub-user-email">{user.email}</span> : null}
                <button
                  className="fr-btn fr-btn--secondary fr-btn--sm"
                  onClick={() => {
                    window.location.href = "/auth/logout";
                  }}
                  type="button"
                >
                  Se deconnecter
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className="hub-app-layout">
        <nav className="hub-main-nav" aria-label="Navigation principale">
          <NavLink
            className={({ isActive }) => `hub-main-nav-link${isActive ? " hub-main-nav-link--active" : ""}`}
            to="/produits"
          >
            Produits
          </NavLink>
          <div className="hub-main-nav-link hub-main-nav-link--disabled" aria-disabled="true">
            <span>Équipements</span>
            <span className="hub-main-nav-soon">À venir</span>
          </div>
        </nav>
        <main className="hub-page">{children}</main>
      </div>
    </>
  );
}
