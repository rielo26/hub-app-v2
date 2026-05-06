import type { Produit } from "@hub/shared";
import { useMemo, useState } from "react";
import { Outlet, useMatch, useNavigate, useSearchParams } from "react-router-dom";

import { paths } from "../../router/paths";
import { AppHeader } from "../components/layout/AppHeader";
import { AppSubnav } from "../components/layout/AppSubnav";
import { FilterSelect } from "../components/produits/FilterSelect";
import { ProduitCard } from "../components/produits/ProduitCard";
import { useProduitsViewModel } from "../viewmodels";

const STATUTS = ["En RUN", "En construction", "En fin de vie", "Décommissionné"];

export function ProduitsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const match = useMatch(paths.produitDetail);
  const selectedId = match?.params.id;
  const { produits, isLoading, error } = useProduitsViewModel();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [statutFilter, setStatutFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [conflictOnly, setConflictOnly] = useState(() => searchParams.get("conflict") === "1");

  const sourceOptions = useMemo(
    () =>
      [...new Set(produits.map((produit) => produit.source).filter(isFilledString))].sort(
        (a, b) => a.localeCompare(b, "fr")
      ),
    [produits]
  );

  const produitsFiltres = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return produits.filter((produit) => {
      const matchSearch = normalizedSearch === "" || getSearchText(produit).includes(normalizedSearch);
      const matchStatut = statutFilter === "" || produit.statut === statutFilter;
      const matchSource = sourceFilter === "" || produit.source === sourceFilter;

      return matchSearch && matchStatut && matchSource;
    });
  }, [produits, search, sourceFilter, statutFilter]);

  function openProduit(id: number | string) {
    navigate(paths.produitDetailHref(String(id)));
  }

  function closeModal() {
    navigate(paths.produits);
  }

  return (
    <div className="hb-products-shell">
      <AppHeader />
      <AppSubnav />

      <main className="hb-products">
        <header className="hb-products-head">
          <div>
            <p className="hb-products-eyebrow">Catalogue</p>
            <h1>Produits</h1>
            <p>Explorez les produits du SI, leurs statuts, sources et responsabilités.</p>
          </div>
          <div className="hb-products-actions">
            <button className="fr-btn fr-btn--secondary" type="button" onClick={() => console.log("TODO export")}>
              Exporter
            </button>
            <button className="fr-btn" type="button" onClick={() => navigate("/produits/nouveau")}>
              Nouveau produit
            </button>
          </div>
        </header>

        <section className="hb-products-panel" aria-label="Filtres produits">
          <div className="hb-products-search">
            <label className="fr-label" htmlFor="search-produit">
              Recherche
            </label>
            <input
              className="fr-input"
              id="search-produit"
              placeholder="Nom, équipe, product manager, technologie..."
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <FilterSelect
            id="filter-statut"
            label="Statut"
            options={STATUTS}
            placeholder="Tous les statuts"
            value={statutFilter}
            onChange={setStatutFilter}
          />

          <FilterSelect
            id="filter-source"
            label="Source"
            options={sourceOptions}
            placeholder="Toutes les sources"
            value={sourceFilter}
            onChange={setSourceFilter}
          />

          <button
            className={`hb-conflict-toggle ${conflictOnly ? "is-active" : ""}`}
            type="button"
            aria-pressed={conflictOnly}
            onClick={() => setConflictOnly((current) => !current)}
          >
            Conflits seulement
          </button>
        </section>

        <div className="hb-products-summary">
          {produitsFiltres.length} produit{produitsFiltres.length !== 1 ? "s" : ""}
          {produits.length !== produitsFiltres.length ? ` sur ${produits.length}` : ""}
        </div>

        {isLoading ? <LoadingState /> : null}
        {error && !isLoading ? <ErrorState error={error} /> : null}

        {!isLoading && !error && produitsFiltres.length > 0 ? (
          <section className="hb-products-grid" aria-label="Liste des produits">
            {produitsFiltres.map((produit) => (
              <ProduitCard key={produit.id} produit={produit} onOpen={openProduit} />
            ))}
          </section>
        ) : null}

        {!isLoading && !error && produitsFiltres.length === 0 ? (
          <div className="hb-products-empty">
            <h2>Aucun résultat</h2>
            <p>Essayez une autre recherche ou modifiez les filtres.</p>
          </div>
        ) : null}
      </main>

      {selectedId ? (
        <div className="hub-modal-overlay" onClick={closeModal} role="presentation">
          <div onClick={(event) => event.stopPropagation()}>
            <Outlet context={{ closeModal }} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="hub-state">
      <div className="fr-spinner" aria-label="Chargement" />
      <p>Chargement des produits...</p>
    </div>
  );
}

function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="fr-alert fr-alert--error">
      <h2 className="fr-alert__title">Erreur de chargement</h2>
      <p>{error instanceof Error ? error.message : "Erreur inconnue"}</p>
    </div>
  );
}

function getSearchText(produit: Produit): string {
  return [
    produit.nom,
    produit.equipeMetier,
    produit.productManager,
    ...(produit.technos ?? [])
  ]
    .filter(isFilledString)
    .join(" ")
    .toLowerCase();
}

function isFilledString(value: string | null): value is string {
  return Boolean(value);
}
