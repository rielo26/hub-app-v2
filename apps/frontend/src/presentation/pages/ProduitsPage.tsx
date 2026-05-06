import { useMemo, useState } from "react";
import { Outlet, useMatch, useNavigate } from "react-router-dom";

import { paths } from "../../router/paths";
import { SourcePill } from "../components/fiche/FicheUI";
import { AppShell } from "../components/layout";
import { useProduitsViewModel } from "../viewmodels";

export function ProduitsPage() {
  const navigate = useNavigate();
  const match = useMatch(paths.produitDetail);
  const selectedId = match?.params.id;
  const { produits, isLoading, error } = useProduitsViewModel();
  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");

  const statutOptions = useMemo(
    () =>
      [...new Set(produits.map((produit) => produit.statut).filter(isFilledString))].sort(
        (a, b) => a.localeCompare(b, "fr")
      ),
    [produits]
  );

  const produitsFiltres = useMemo(() => {
    const normalizedSearch = search.toLowerCase();

    return produits.filter((produit) => {
      const matchSearch = produit.nom.toLowerCase().includes(normalizedSearch);
      const matchStatut = statutFilter === "" || produit.statut === statutFilter;

      return matchSearch && matchStatut;
    });
  }, [produits, search, statutFilter]);

  function closeModal() {
    navigate(paths.produits);
  }

  return (
    <AppShell>
      <div className="hub-products-layout">
        <div className="hub-products-toolbar">
          <div className="hub-products-filters">
            <div className="fr-input-group">
              <input
                className="fr-input"
                id="search-produit"
                placeholder="Nom du produit..."
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="fr-select-group">
              <select
                className="fr-select"
                id="filter-statut"
                {...selectPlaceholder("Tous les statuts")}
                value={statutFilter}
                onChange={(event) => setStatutFilter(event.target.value)}
              >
                <option value="">Tous les statuts</option>
                {statutOptions.map((statut) => (
                  <option key={statut} value={statut}>
                    {statut}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="hub-products-count">
            {produitsFiltres.length} produit{produitsFiltres.length !== 1 ? "s" : ""}
            {produits.length !== produitsFiltres.length ? ` sur ${produits.length}` : ""}
          </div>
        </div>

        {isLoading ? <LoadingState /> : null}
        {error && !isLoading ? <ErrorState error={error} /> : null}

        {!isLoading && !error ? (
          <div className="hub-products-grid">
            {produitsFiltres.map((produit) => (
              <button
                key={produit.id}
                className={`hub-prod-card ${selectedId === String(produit.id) ? "hub-prod-card--active" : ""}`}
                onClick={() => navigate(paths.produitDetailHref(String(produit.id)))}
                type="button"
              >
                <div className="hub-prod-card-header">
                  <span className="hub-prod-card-nom">{produit.nom}</span>
                  {produit.statut ? (
                    <span className="hub-prod-card-badges">
                      <span className="fr-badge">{produit.statut}</span>
                      {!produit.statutValide ? <SourcePill source="metier" locked={false} /> : null}
                    </span>
                  ) : null}
                </div>
                {produit.contexte ? (
                  <span className="hub-prod-card-desc">{produit.contexte}</span>
                ) : null}
                <div className="hub-prod-card-footer">
                  {produit.source ? <span className="fr-badge fr-badge--blue-cumulus">{produit.source}</span> : null}
                  {produit.productManager ? (
                    <span className="hub-prod-card-sub">{produit.productManager}</span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {!isLoading && selectedId ? (
          <div className="hub-modal-overlay" onClick={closeModal} role="presentation">
            <div
              aria-modal="true"
              className="hub-modal"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
            >
              <Outlet context={{ closeModal }} />
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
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

function isFilledString(value: string | null): value is string {
  return Boolean(value);
}

function selectPlaceholder(value: string): Record<"placeholder", string> {
  return { placeholder: value };
}
