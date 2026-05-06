import type { FieldDiff, GristRow, Produit } from "@hub/shared";
import {
  toNullableBoolean,
  toNullablePositiveNumber,
  toNullableString,
  toNumber,
  toStringArray
} from "@hub/shared";

type RawFields = Record<string, unknown>;

export function gristRowToProduit(row: GristRow<RawFields>): Produit {
  const fields = row.fields;
  const hubStatut = toNullableString(fields.statut);
  const sourceFields = toNullableString(fields.source_fields);

  return {
    id: row.id,
    nom:
      toNullableString(fields.Nom_Affiche) ??
      toNullableString(fields.Nom_projet) ??
      toNullableString(fields.Cle_Source) ??
      `Produit #${row.id}`,
    statut: hubStatut,
    statutValide: hubStatut !== null && !isSourceManagedField(sourceFields, "statut"),
    contexte: toNullableString(fields.Contexte_projet),
    objectif: toNullableString(fields.Objectif_projet),
    enjeux: toNullableString(fields.Enjeux_projet),
    planning: toNullableString(fields.Planning_projet),
    acteurs: toNullableString(fields.Acteurs_projet),
    equipeMetier: toNullableString(fields.Equipe_metier),
    productManager: toNullableString(fields.Product_manager),
    acteursMetierSI: toNullableString(fields.Acteurs_metier_SI_applicatif),
    productOwner: toNullableString(fields.Product_owner),
    designer: toNullableString(fields.Designer),
    architecteSI: toNullableString(fields.Architecte_SI),
    developpeur: toNullableString(fields.Developpeur),
    production: toNullableString(fields.Production),
    sourceFields,
    source: toNullableString(fields.source),
    cleSource: toNullableString(fields.Cle_Source),
    hubId: toNumber(fields.Produit),
    sdpcId: toNullablePositiveNumber(fields.sdpsn_id),
    typeDonnees: toStringArray(fields.Type_donnees),
    modeEchange: toStringArray(fields.Mode_echange),
    sensibiliteDonnees: toStringArray(fields.Sensibilite_donnees),
    servicesUtilises: toNullableString(fields.Services_utilises),
    dependancesSI: toNullableString(fields.Dependances_SI),
    contientFichiers: toNullableBoolean(fields.Contient_fichiers),
    besoinDictDisponibilite: toNullablePositiveNumber(fields.Besoin_DICT_Disponibilite),
    besoinDictIntegrite: toNullablePositiveNumber(fields.Besoin_DICT_Integrite),
    besoinDictConfidentialite: toNullablePositiveNumber(fields.Besoin_DICT_Confidentialite),
    besoinDictTracabilite: toNullablePositiveNumber(fields.Besoin_DICT_Tracabilite),
    periodeStandard: toNullableString(fields.Periode_standard),
    periodeCritique: toNullableString(fields.Periode_critique),
    periodeCharge: toNullableString(fields.Periode_charge),
    pca: toNullableBoolean(fields.PCA),
    pra: toNullableBoolean(fields.PRA),
    pdma: toNullableString(fields.PDMA),
    dmia: toNullableString(fields.DMIA),
    impactPerteDonnees: toNullableString(fields.Impact_perte_donnees),
    impactDefaillance: toNullableString(fields.Impact_defaillance),
    batchs: toNullableString(fields.Batchs),
    technos: toStringArray(fields.Technos),
    conflictDiff: (row as { conflictDiff?: Record<string, FieldDiff> }).conflictDiff ?? undefined
  };
}

function isSourceManagedField(sourceFields: string | null, fieldKey: string): boolean {
  if (!sourceFields) return false;
  try {
    const parsed = JSON.parse(sourceFields) as unknown;
    return Boolean(parsed && typeof parsed === "object" && fieldKey in parsed);
  } catch {
    return false;
  }
}
