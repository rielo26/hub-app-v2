export type SourceKey = "cmdb" | "cloud" | "vcenter" | "metier" | "manuel";

export type FieldSource = {
  source: SourceKey;
  locked: boolean;
};

export const FIELD_SOURCES: Record<string, FieldSource> = {
  Nom_projet: { source: "metier", locked: false },
  Contexte_projet: { source: "metier", locked: false },
  Enjeux_projet: { source: "metier", locked: false },
  Acteurs_projet: { source: "metier", locked: false },
  objectif: { source: "metier", locked: false }
};
