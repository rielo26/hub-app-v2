import { Link, useLocation } from "react-router-dom";

export function AppSubnav() {
  const { pathname } = useLocation();

  const isHome = pathname === "/" || pathname === "";
  const isProduits = pathname.startsWith("/produits");

  return (
    <nav className="hub-subnav" aria-label="Navigation principale">
      <div className="hub-subnav-inner">
        <Link
          to="/"
          className={`hub-nav-link ${isHome ? "is-active" : ""}`}
        >
          Accueil
        </Link>
        <Link
          to="/produits"
          className={`hub-nav-link ${isProduits ? "is-active" : ""}`}
        >
          Produits
        </Link>
        <button type="button" className="hub-nav-link is-disabled" disabled>
          Équipements <span className="soon">à venir</span>
        </button>
      </div>
    </nav>
  );
}
