import type { GristRow, ProduitHUB } from "@hub/shared";
import {
  toNullableBoolean,
  toNullablePositiveNumber,
  toNullableString,
  toStringArray
} from "@hub/shared";

type ProduitHUBFields = Record<string, unknown>;

export function toProduitHUB(row: GristRow<ProduitHUBFields>): ProduitHUB {
  return {
    id: row.id,
    source_fields: toNullableString(row.fields.source_fields),
    ref_sdpc: toNullablePositiveNumber(row.fields.ref_sdpc),
    statut: toNullableString(row.fields.statut),
    Nom_projet: toNullableString(row.fields.Nom_projet),
    Contexte_projet: toNullableString(row.fields.Contexte_projet),
    Enjeux_projet: toNullableString(row.fields.Enjeux_projet),
    Acteurs_projet: toNullableString(row.fields.Acteurs_projet),
    Equipe_metier: toNullableString(row.fields.Equipe_metier),
    Product_manager: toNullableString(row.fields.Product_manager),
    Acteurs_metier_SI_applicatif: toNullableString(row.fields.Acteurs_metier_SI_applicatif),
    Product_owner: toNullableString(row.fields.Product_owner),
    Designer: toNullableString(row.fields.Designer),
    Architecte_SI: toNullableString(row.fields.Architecte_SI),
    Developpeur: toNullableString(row.fields.Developpeur),
    Production: toNullableString(row.fields.Production),
    Type_donnees: toStringArray(row.fields.Type_donnees),
    Mode_echange: toStringArray(row.fields.Mode_echange),
    Sensibilite_donnees: toStringArray(row.fields.Sensibilite_donnees),
    Services_utilises: toNullableString(row.fields.Services_utilises),
    Dependances_SI: toNullableString(row.fields.Dependances_SI),
    Contient_fichiers: toNullableBoolean(row.fields.Contient_fichiers),
    Besoin_DICT_Disponibilite: toNullablePositiveNumber(row.fields.Besoin_DICT_Disponibilite),
    Besoin_DICT_Integrite: toNullablePositiveNumber(row.fields.Besoin_DICT_Integrite),
    Besoin_DICT_Confidentialite: toNullablePositiveNumber(row.fields.Besoin_DICT_Confidentialite),
    Besoin_DICT_Tracabilite: toNullablePositiveNumber(row.fields.Besoin_DICT_Tracabilite),
    Periode_standard: toNullableString(row.fields.Periode_standard),
    Periode_critique: toNullableString(row.fields.Periode_critique),
    Periode_charge: toNullableString(row.fields.Periode_charge),
    PCA: toNullableBoolean(row.fields.PCA),
    PRA: toNullableBoolean(row.fields.PRA),
    PDMA: toNullableString(row.fields.PDMA),
    DMIA: toNullableString(row.fields.DMIA),
    Impact_perte_donnees: toNullableString(row.fields.Impact_perte_donnees),
    Impact_defaillance: toNullableString(row.fields.Impact_defaillance),
    Batchs: toNullableString(row.fields.Batchs),
    Technos: toStringArray(row.fields.Technos)
  };
}
