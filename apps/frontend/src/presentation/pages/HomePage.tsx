import type { FormEvent } from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AppHeader } from "../components/layout/AppHeader";
import { AppSubnav } from "../components/layout/AppSubnav";

// TODO: remplacer ces compteurs par les vraies métriques backend.
const STATS = {
  products: 405,
  conflicts: 12,
  pipelines: 3
};

const SUGGESTIONS = ["Messagerie", "Cloud", "Référentiel", "Application métier"];

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateToSearch(query);
  }

  function navigateToSearch(value: string) {
    const normalized = value.trim();
    navigate(normalized ? `/produits?q=${encodeURIComponent(normalized)}` : "/produits");
  }

  return (
    <div className="hub-home-shell">
      <AppHeader />
      <AppSubnav />

      <main className="hub-home">
        <section className="hub-home-hero" aria-labelledby="home-title">
          <p className="hub-home-eyebrow">Cartographie du SI</p>
          <h1 id="home-title">Que cherchez-vous&nbsp;?</h1>
          <p className="hub-home-intro">
            Recherchez un produit, inspectez sa fiche et retrouvez rapidement les informations métier, équipe et architecture.
          </p>

          <form className="hub-home-search" onSubmit={submitSearch}>
            <label className="fr-label" htmlFor="home-search">
              Recherche
            </label>
            <div className="hub-home-search-row">
              <input
                className="fr-input"
                id="home-search"
                placeholder="Nom du produit, contexte, responsable..."
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button className="fr-btn" type="submit">
                Rechercher
              </button>
            </div>
          </form>

          <div className="hub-home-chips" aria-label="Suggestions de recherche">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                className="hub-home-chip"
                type="button"
                onClick={() => navigateToSearch(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </section>

        <section className="hub-home-cards" aria-label="Accès rapides">
          <button className="hub-home-card" type="button" onClick={() => navigate("/produits")}>
            <span className="hub-home-card-kicker">Catalogue</span>
            <strong>{STATS.products} produits</strong>
            <span>Parcourir la cartographie applicative.</span>
          </button>

          <button
            className={`hub-home-card ${STATS.conflicts > 0 ? "card--alert" : ""}`}
            type="button"
            onClick={() => navigate("/produits?conflict=1")}
          >
            <span className="hub-home-card-kicker">Conflits</span>
            <strong>{STATS.conflicts} à traiter</strong>
            <span>Identifier les écarts entre HUB et les sources.</span>
          </button>

          <button className="hub-home-card" type="button" onClick={() => navigate("/pipelines")}>
            <span className="hub-home-card-kicker">Pipelines</span>
            <strong>{STATS.pipelines} synchronisations</strong>
            <span>Suivre les traitements d'alimentation.</span>
          </button>
        </section>

        <aside className="hub-home-meta" aria-label="Synthèse">
          <span>{STATS.products} produits référencés</span>
          <span>{STATS.conflicts} conflits ouverts</span>
          <span>{STATS.pipelines} pipelines suivis</span>
        </aside>
      </main>
    </div>
  );
}
