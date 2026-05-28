export type SourceKey = "cmdb" | "cloud" | "vcenter" | "metier" | "manuel";

export type LockMode = "locked" | "source-priority" | "hub-master";

export type FieldSource = {
  source: SourceKey;
  lock: LockMode;
};

// Champs gérés par une source externe.
// locked          → source maître, HUB ne peut pas modifier
// source-priority → source prime quand elle a une valeur ; HUB peut renseigner si source vide
// hub-master      → HUB arbitre les conflits (résolution manuelle)
export const FIELD_SOURCES: Record<string, FieldSource> = {
  Nom_projet:      { source: "metier", lock: "locked" },
  Contexte_projet: { source: "metier", lock: "source-priority" },
  Enjeux_projet:   { source: "metier", lock: "source-priority" },
  Acteurs_projet:  { source: "metier", lock: "source-priority" },
  Equipe_metier:   { source: "metier", lock: "source-priority" },
  Product_manager: { source: "metier", lock: "source-priority" },
  statut:          { source: "metier", lock: "hub-master" },
};
