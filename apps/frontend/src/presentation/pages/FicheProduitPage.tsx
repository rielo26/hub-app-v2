import type { Produit, ProduitHUBEditFields, ProduitSDPC } from "@hub/shared";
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
    fields: buildFields(produit, vm.sdpcData)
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

function buildFields(produit: Produit, sdpcData: ProduitSDPC | null): Record<string, FieldEntry> {
  const sourceFields = parseSourceFields(produit.sourceFields);
  const isManaged = (key: string) => key in sourceFields;
  const hasConflict = (hub: string | null, sdpc: string | null, key: string) =>
    isManaged(key) && hub !== null && sdpc !== null && hub !== sdpc;

  return {
    contexte: {
      hub: produit.contexte,
      sdpc: sdpcData?.Contexte_projet ?? null,
      source: null,
      conflict: false
    },
    objectif: {
      hub: produit.objectif,
      sdpc: null,
      source: "SDPC",
      conflict: false
    },
    enjeux: {
      hub: produit.enjeux,
      sdpc: sdpcData?.Enjeux_projet ?? null,
      source: "SDPC",
      conflict: hasConflict(produit.enjeux, sdpcData?.Enjeux_projet ?? null, "Enjeux_projet")
    },
    acteursProjet: {
      hub: produit.acteurs,
      sdpc: sdpcData?.Acteurs_projet ?? null,
      source: "SDPC",
      conflict: hasConflict(produit.acteurs, sdpcData?.Acteurs_projet ?? null, "Acteurs_projet")
    }
  };
}
