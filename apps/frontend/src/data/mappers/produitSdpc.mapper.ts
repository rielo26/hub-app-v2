import type { GristRow, ProduitSDPC } from "@hub/shared";
import { toNullableString } from "@hub/shared";

type RawFields = Record<string, unknown>;

export function gristRowToProduitSDPC(row: GristRow<RawFields>): ProduitSDPC {
  return {
    id: row.id,
    statut: toNullableString(row.fields.statut),
    Nom_projet: toNullableString(row.fields.Nom_projet),
    Contexte_projet: toNullableString(row.fields.Contexte_projet),
    Enjeux_projet: toNullableString(row.fields.Enjeux_projet),
    Acteurs_projet: toNullableString(row.fields.Acteurs_projet),
    Equipe_metier: toNullableString(row.fields.Equipe_metier),
    Product_manager: toNullableString(row.fields.Product_manager)
  };
}
