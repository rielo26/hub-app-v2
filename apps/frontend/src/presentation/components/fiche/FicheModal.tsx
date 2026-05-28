import type { HistoriqueEntry, Produit, ProduitHUBEditFields } from "@hub/shared";
import { useEffect } from "react";

import { StatutPill } from "../ui/StatutPill";
import { ConflictBanner } from "./ConflictBanner";
import { FicheTabs } from "./FicheTabs";
import type { FicheTab } from "./FicheTabs";
import { HUB_EDIT_FORM_ID } from "./tabs/InfoEdit";

type FicheModalProps = {
  activeTab: FicheTab;
  entries: HistoriqueEntry[];
  isEditing: boolean;
  isSaving: boolean;
  produit: Produit;
  onClose: () => void;
  onResolveAll?: (winner: "hub" | "sdpc") => void;
  onSave: (fields: Partial<ProduitHUBEditFields>) => Promise<void>;
  onResolveField?: (key: string, winner: "hub" | "sdpc") => void;
  onSetEditing: (value: boolean) => void;
  onTabChange: (tab: FicheTab) => void;
};

const TABS: Array<{ id: FicheTab; label: string }> = [
  { id: "info", label: "Informations" },
  { id: "equipe", label: "Équipe" },
  { id: "architecture", label: "Architecture" },
  { id: "history", label: "Historique" }
];

export function FicheModal({
  activeTab,
  entries,
  isEditing,
  isSaving,
  produit,
  onClose,
  onResolveAll,
  onSave,
  onResolveField,
  onSetEditing,
  onTabChange
}: FicheModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSubmit(formData: FormData) {
    await onSave(formDataToPatch(formData));
  }

  const isEditableTab = activeTab === "info" || activeTab === "equipe";
  const conflictCount = Object.values(produit.conflictDiff ?? {})
    .filter((d) => d.conflict).length;

  return (
    <article className="hf-modal">
      <header className="hf-modal-head">
        <div>
          <div className="hf-meta" />
          <div className="hf-title-row">
            <h2>{produit.nom}</h2>
            <StatutPill statut={produit.statut} />
            {produit.conflictDiff?.["statut"]?.conflict ? (
              <span className="hf-source-pill hf-source-pill--conflict" title={`Statut SDPC : ${produit.conflictDiff["statut"].sdpc}`}>
                Conflit statut
              </span>
            ) : null}
          </div>
          <p>{produit.contexte ?? "Aucun contexte renseigné."}</p>
        </div>
        <button className="hf-close" type="button" aria-label="Fermer" onClick={onClose}>
          ×
        </button>
      </header>

      <ConflictBanner count={conflictCount} onResolveAll={onResolveAll} />

      <nav className="hf-tabs" aria-label="Onglets fiche produit">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? "is-active" : ""}
            type="button"
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="hf-modal-body">
        <FicheTabs
          activeTab={activeTab}
          entries={entries}
          isEditing={isEditing}
          produit={produit}
          onResolveField={onResolveField}
          onSubmit={handleSubmit}
        />
      </div>

      <footer className="hf-modal-foot">
        {isEditing ? (
          <>
            <button type="button" className="fr-btn fr-btn--secondary" onClick={() => onSetEditing(false)}>
              Annuler
            </button>
            {isEditableTab ? (
              <button className="fr-btn" disabled={isSaving} form={HUB_EDIT_FORM_ID} type="submit">
                {isSaving ? "Enregistrement..." : "Enregistrer"}
              </button>
            ) : null}
          </>
        ) : isEditableTab ? (
          <button
            type="button"
            className="fr-btn"
            onClick={() => onSetEditing(true)}
          >
            Modifier
          </button>
        ) : null}
      </footer>
    </article>
  );
}

function formDataToPatch(formData: FormData): Partial<ProduitHUBEditFields> {
  const fields: Partial<ProduitHUBEditFields> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") {
      fields[key as keyof ProduitHUBEditFields] = value.trim() === "" ? null : value;
    }
  }

  return fields;
}
