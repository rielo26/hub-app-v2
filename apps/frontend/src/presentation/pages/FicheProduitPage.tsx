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
  const sourceFields = parseSourceFields(produit.sourceFields);
  const isManaged = (key: string) => key in sourceFields;

  // VUE_FICHE_Produit - colonnes a ajouter pour support conflit complet :
  // Contexte_projet_hub, Contexte_projet_sdpc, Contexte_projet_conflict
  // Enjeux_projet_hub, Enjeux_projet_sdpc, Enjeux_projet_conflict
  // Acteurs_projet_hub, Acteurs_projet_sdpc, Acteurs_projet_conflict
  // statut_hub, statut_sdpc, statut_conflict
  // Equipe_metier_hub, Equipe_metier_sdpc, Equipe_metier_conflict
  // Product_manager_hub, Product_manager_sdpc, Product_manager_conflict
  return {
    contexte: {
      hub: produit.contexte,
      sdpc: null,
      source: isManaged("Contexte_projet") ? "SDPC" : null,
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
      sdpc: null,
      source: isManaged("Enjeux_projet") ? "SDPC" : null,
      conflict: false
    },
    acteursProjet: {
      hub: produit.acteurs,
      sdpc: null,
      source: isManaged("Acteurs_projet") ? "SDPC" : null,
      conflict: false
    }
  };
}
