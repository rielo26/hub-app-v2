interface AppHeaderProps {
  user?: string;
}

export function AppHeader({ user }: AppHeaderProps) {
  const initials = computeInitials(user);
  return (
    <header className="hub-header">
      <div className="hub-header-inner">
        <div className="hub-brand">
          <div className="hub-logo" aria-label="République Française">
            <div className="hub-logo-flag" aria-hidden="true">
              <span className="bleu" />
              <span className="blanc" />
              <span className="rouge" />
            </div>
            <div className="hub-logo-text">
              <span>République</span>
              <span>Française</span>
            </div>
          </div>
          <div className="hub-brand-text">
            <div className="title">HUB App v2</div>
            <div className="tagline">Cartographie du Système d&apos;Information</div>
          </div>
        </div>

        <div className="hub-header-spacer" />

        {user ? (
          <div className="hub-user">
            <div className="hub-user-avatar">{initials}</div>
            <span>{user}</span>
            <button
              type="button"
              className="fr-btn fr-btn--secondary fr-btn--sm"
              onClick={() => { window.location.href = "/auth/logout"; }}
            >
              Se déconnecter
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}

function computeInitials(user?: string): string {
  if (!user) return "?";
  const local = user.split("@")[0] ?? "";
  return local
    .split(".")
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
