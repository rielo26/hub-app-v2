import type { GristRow, ProduitSDPC, ProduitSDPCOverlapFields } from "@hub/shared";
import { toNullableString } from "@hub/shared";

type ProduitSDPCFields = Record<string, unknown>;

const SDPC_OVERLAP_FIELDS = [
  "statut",
  "Nom_projet",
  "Contexte_projet",
  "Enjeux_projet",
  "Acteurs_projet",
  "Equipe_metier",
  "Product_manager"
] as const satisfies ReadonlyArray<keyof ProduitSDPCOverlapFields>;

export function toProduitSDPC(row: GristRow<ProduitSDPCFields>): ProduitSDPC {
  const fields = SDPC_OVERLAP_FIELDS.reduce<ProduitSDPCOverlapFields>((acc, field) => {
    acc[field] = toNullableString(row.fields[field]);
    return acc;
  }, {
    statut: null,
    Nom_projet: null,
    Contexte_projet: null,
    Enjeux_projet: null,
    Acteurs_projet: null,
    Equipe_metier: null,
    Product_manager: null
  });

  return { id: row.id, ...fields };
}
