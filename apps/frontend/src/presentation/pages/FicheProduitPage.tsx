import type { Produit, ProduitHUBEditFields } from "@hub/shared";
import { useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";

import type { FieldEntry } from "../components/fiche/Field";
import { FicheModal } from "../components/fiche/FicheModal";
import type { FicheTab } from "../components/fiche/FicheTabs";
import { useFicheProduitViewModel } from "../viewmodels";
import { parseSourceFields } from "../../domain/usecases";

type ProduitWithFields = Produit & {
  fields: Record<string, FieldEntry>;
};

export function FicheProduitPage() {
  const { id } = useParams();
  const { closeModal } = useOutletContext<{ closeModal: () => void }>();
  const vm = useFicheProduitViewModel(id);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<FicheTab>("info");
  const produit = vm.produit;

  async function handleSave(fields: Partial<ProduitHUBEditFields>) {
    await vm.patchHub(fields);
    setIsEditing(false);
  }

  if (vm.isLoading) {
    return (
      <div className="hf-state">
        <div className="fr-spinner" aria-label="Chargement" />
        <p>Chargement du produit...</p>
      </div>
    );
  }

  if (vm.error) {
    return (
      <div className="fr-alert fr-alert--error">
        <h1 className="fr-alert__title">Erreur de chargement</h1>
        <p>{vm.error instanceof Error ? vm.error.message : "Erreur inconnue"}</p>
      </div>
    );
  }

  if (!produit) {
    return (
      <div className="fr-alert fr-alert--warning">
        <h1 className="fr-alert__title">Produit introuvable</h1>
        <p>Aucun produit ne correspond à l'identifiant demandé.</p>
      </div>
    );
  }

  const enrichedProduit: ProduitWithFields = {
    ...produit,
    fields: buildFields(produit)
  };

  return (
    <FicheModal
      activeTab={activeTab}
      entries={vm.historique}
      isEditing={isEditing}
      isSaving={vm.isPatchingHub}
      produit={enrichedProduit}
      onClose={closeModal}
      onResolveAll={vm.onResolveAll}
      onResolveField={vm.onResolveField}
      onSave={handleSave}
      onSetEditing={setIsEditing}
      onTabChange={setActiveTab}
    />
  );
}

function buildFields(produit: Produit): Record<string, FieldEntry> {
  const diff = produit.conflictDiff ?? {};
  const sourceFields = parseSourceFields(produit.sourceFields);
  const get = (key: string, fallback: string | null): FieldEntry => {
    const entry = diff[key];
    if (entry) {
      return {
        hub: entry.hub,
        sdpc: entry.sdpc,
        source: entry.source === "SDPC" ? "SDPC" : null,
        conflict: entry.conflict,
        lock: entry.lock
      };
    }

    return {
      hub: fallback,
      sdpc: null,
      source: key in sourceFields ? "SDPC" : null,
      conflict: false
    };
  };

  return {
    contexte: {
      ...get("Contexte_projet", produit.contexte),
      hub: produit.contexte
    },
    objectif: {
      hub: produit.objectif,
      sdpc: null,
      source: "SDPC",
      conflict: false
    },
    enjeux: get("Enjeux_projet", produit.enjeux),
    acteursProjet: get("Acteurs_projet", produit.acteurs)
  };
}
