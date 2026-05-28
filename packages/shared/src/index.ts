// HUB_Catalogue_Produits — champs HUB (éditables)
export type ProduitHUBFields = {
  source: string | null;
  ref_sdpc: number | null;              // Ref:SDPC_Produits
  ref_hub_tech: number | null;          // Ref:HUB_Produits_technique
  statut: string | null;
  Nom_projet: string | null;
  Contexte_projet: string | null;
  Enjeux_projet: string | null;
  Acteurs_projet: string | null;
  source_fields: string | null;         // JSON — champs gérés par la source
  source_fields2: string | null;
  Equipe_metier: string | null;
  Product_manager: string | null;
  Acteurs_metier_SI_applicatif: string | null;
  Product_owner: string | null;
  Designer: string | null;
  Architecte_SI: string | null;
  Developpeur: string | null;
  Production: string | null;
  // Champs DA
  Type_donnees: string[] | null;
  Mode_echange: string[] | null;
  Sensibilite_donnees: string[] | null;
  Services_utilises: string | null;
  Dependances_SI: string | null;
  Contient_fichiers: boolean | null;
  Besoin_DICT_Disponibilite: number | null;
  Besoin_DICT_Integrite: number | null;
  Besoin_DICT_Confidentialite: number | null;
  Besoin_DICT_Tracabilite: number | null;
  Periode_standard: string | null;
  Periode_critique: string | null;
  Periode_charge: string | null;
  PCA: boolean | null;
  PRA: boolean | null;
  PDMA: string | null;
  DMIA: string | null;
  Impact_perte_donnees: string | null;
  Impact_defaillance: string | null;
  Batchs: string | null;
  Technos: string[] | null;
};

// Champs éditables HUB (formulaire d'édition)
export type ProduitHUBEditFields = {
  statut: string | null;
  Nom_projet: string | null;
  Contexte_projet: string | null;
  Enjeux_projet: string | null;
  Acteurs_projet: string | null;
  Equipe_metier: string | null;
  Product_manager: string | null;
  Acteurs_metier_SI_applicatif: string | null;
  Product_owner: string | null;
  Designer: string | null;
  Architecte_SI: string | null;
  Developpeur: string | null;
  Production: string | null;
  Services_utilises: string | null;
  Dependances_SI: string | null;
  Periode_standard: string | null;
  Periode_critique: string | null;
  Periode_charge: string | null;
  PDMA: string | null;
  DMIA: string | null;
  Impact_perte_donnees: string | null;
  Impact_defaillance: string | null;
  Batchs: string | null;
};

// Champs DA non-texte éditables (Bool, ChoiceList, Int)
export type ProduitHUBDAEditFields = {
  Type_donnees: string[] | null;
  Mode_echange: string[] | null;
  Sensibilite_donnees: string[] | null;
  Contient_fichiers: boolean | null;
  Besoin_DICT_Disponibilite: number | null;
  Besoin_DICT_Integrite: number | null;
  Besoin_DICT_Confidentialite: number | null;
  Besoin_DICT_Tracabilite: number | null;
  PCA: boolean | null;
  PRA: boolean | null;
  Technos: string[] | null;
};

// Enregistrement HUB complet (lecture + édition)
export type ProduitHUB = {
  id: number;
  source_fields: string | null;
  ref_sdpc: number | null;
} & ProduitHUBEditFields & ProduitHUBDAEditFields;

// Map champ → nom source (ex: { "Nom_projet": "SDPC" })
export type SourceFields = Record<string, string>;

// État d'un champ HUB vis-à-vis de la source
export type FieldConflictState =
  | { kind: "ok" }
  | { kind: "source-managed"; sourceName: string }
  | { kind: "conflict"; sourceName: string; sourceValue: string | null };

export type HistoriqueEntry = {
  date: number;
  auteur: string;
  action: string;
  table_cible: string;
  record_id: number;
  record_label: string;
  champ: string;
  ancienne_valeur: string;
  nouvelle_valeur: string;
};

// SDPC_Produits — champs source (read-only)
export type ProduitSDPCFields = {
  Nom_projet: string | null;
  Contexte_projet: string | null;
  Objectif_projet: string | null;
  Enjeux_projet: string | null;
  Planning_projet: string | null;
  Acteurs_projet: string | null;
  statut: string | null;
  Equipe_metier: string | null;
  Product_manager: string | null;
};

// Champs SDPC qui peuvent chevaucher les champs HUB éditables
export type ProduitSDPCOverlapFields = {
  statut: string | null;
  Nom_projet: string | null;
  Contexte_projet: string | null;
  Enjeux_projet: string | null;
  Acteurs_projet: string | null;
  Equipe_metier: string | null;
  Product_manager: string | null;
};

export type ProduitSDPC = {
  id: number;
} & ProduitSDPCOverlapFields;

// VUE_FICHE_Produit — vue Grist pre-calculée (source principale pour le front)
export type VueFicheProduitFields = {
  Cle_Source: string | null;
  Produit: number;
  Nom_Affiche: string | null;
  Statut: string | null;
  Description: string | null;
  Chef_de_produit: string | null;
  Parent_SDPSN: string | null;
  Apps_Liees: string | null;
  Equipements_Lies: string | null;
  Nb_Instances: number;
  Nb_Equipements: number;
  Nb_Liens_Entrants: number;
  Nb_Liens_Sortants: number;
  Cycle_Detecte: boolean;
  source: string | null;
  sdpsn_id: number | null;
  hub_tech_id: number | null;
  // Colonnes formules Grist ($Produit.xxx) :
  Nom_projet: string | null;
  Contexte_projet: string | null;
  Enjeux_projet: string | null;
  Acteurs_projet: string | null;
  Equipe_metier: string | null;
  Product_manager: string | null;
  Acteurs_metier_SI_applicatif: string | null;
  Product_owner: string | null;
  Designer: string | null;
  Architecte_SI: string | null;
  Developpeur: string | null;
  Production: string | null;
  statut: string | null;
  source_fields: string | null;
  // Colonnes formules DA ($Produit.xxx)
  Type_donnees: string[] | null;
  Mode_echange: string[] | null;
  Sensibilite_donnees: string[] | null;
  Services_utilises: string | null;
  Dependances_SI: string | null;
  Contient_fichiers: boolean | null;
  Besoin_DICT_Disponibilite: number | null;
  Besoin_DICT_Integrite: number | null;
  Besoin_DICT_Confidentialite: number | null;
  Besoin_DICT_Tracabilite: number | null;
  Periode_standard: string | null;
  Periode_critique: string | null;
  Periode_charge: string | null;
  PCA: boolean | null;
  PRA: boolean | null;
  PDMA: string | null;
  DMIA: string | null;
  Impact_perte_donnees: string | null;
  Impact_defaillance: string | null;
  Batchs: string | null;
  Technos: string[] | null;
};

// Modèle domaine unifié (mappé depuis VUE_FICHE_Produit)
export type Produit = {
  id: number;
  nom: string;
  statut: string | null;
  statutValide: boolean;
  contexte: string | null;
  objectif: string | null;
  enjeux: string | null;
  planning: string | null;
  acteurs: string | null;
  equipeMetier: string | null;
  productManager: string | null;
  acteursMetierSI: string | null;
  productOwner: string | null;
  designer: string | null;
  architecteSI: string | null;
  developpeur: string | null;
  production: string | null;
  sourceFields: string | null;
  source: string | null;
  cleSource: string | null;
  hubId: number;
  sdpcId: number | null;
  // Champs DA
  typeDonnees: string[] | null;
  modeEchange: string[] | null;
  sensibiliteDonnees: string[] | null;
  servicesUtilises: string | null;
  dependancesSI: string | null;
  contientFichiers: boolean | null;
  besoinDictDisponibilite: number | null;
  besoinDictIntegrite: number | null;
  besoinDictConfidentialite: number | null;
  besoinDictTracabilite: number | null;
  periodeStandard: string | null;
  periodeCritique: string | null;
  periodeCharge: string | null;
  pca: boolean | null;
  pra: boolean | null;
  pdma: string | null;
  dmia: string | null;
  impactPerteDonnees: string | null;
  impactDefaillance: string | null;
  batchs: string | null;
  technos: string[] | null;
  conflictDiff?: Record<string, FieldDiff>;
};

export type FieldDiff = { hub: string | null; sdpc: string | null; source: string; conflict: boolean; lock?: "locked" | "source-priority" | "hub-master" };

export type StatutMapping = {
  statut_source: string;
  statut_hub_suggere: string | null;
};

export type Equipement = {
  id: string;
  nom: string;
  type: string;
};

export type UserPermissions = {
  userId: string;
  email: string;
  role: "owner" | "editor" | "viewer";
};

export type GristRow<T> = {
  id: number;
  fields: T;
};

export {
  toNullableBoolean,
  toNullableNumber,
  toNullablePositiveNumber,
  toNullableString,
  toNumber,
  toStringArray,
  toStringValue
} from "./converters.js";
export { FIELD_SOURCES } from "./field-sources.js";
export type { FieldSource, LockMode, SourceKey } from "./field-sources.js";
