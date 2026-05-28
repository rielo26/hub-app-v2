import type { HistoriqueEntry, Produit } from "@hub/shared";

import { ArchitectureTab } from "./tabs/ArchitectureTab";
import { EquipeTab } from "./tabs/EquipeTab";
import { HistoryTab } from "./tabs/HistoryTab";
import { InfoEdit } from "./tabs/InfoEdit";
import { InfoTab } from "./tabs/InfoTab";

export type FicheTab = "info" | "equipe" | "architecture" | "history";

export function FicheTabs({
  activeTab,
  entries,
  isEditing,
  produit,
  onResolveField,
  onSubmit
}: {
  activeTab: FicheTab;
  entries: HistoriqueEntry[];
  isEditing: boolean;
  produit: Produit;
  onResolveField?: (key: string, winner: "hub" | "sdpc") => void;
  onSubmit: (formData: FormData) => void;
}) {
  if (activeTab === "info") {
    return isEditing
      ? <InfoEdit produit={produit} onSubmit={onSubmit} />
      : <InfoTab produit={produit} onResolveField={onResolveField} />;
  }

  if (activeTab === "equipe") {
    return <EquipeTab isEditing={isEditing} produit={produit} onResolveField={onResolveField} onSubmit={onSubmit} />;
  }

  if (activeTab === "architecture") {
    return <ArchitectureTab produit={produit} />;
  }

  return <HistoryTab entries={entries} />;
}
