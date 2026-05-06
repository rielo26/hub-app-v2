import type { GristRow, HistoriqueEntry } from "@hub/shared";
import { toNullableNumber, toNullableString, toStringValue } from "@hub/shared";

type HistoriqueFields = Record<string, unknown>;

export function toHistoriqueEntry(row: GristRow<HistoriqueFields>): HistoriqueEntry {
  return {
    date: toNullableNumber(row.fields.date) ?? 0,
    auteur: toNullableString(row.fields.auteur) ?? "",
    action: toNullableString(row.fields.action) ?? "",
    table_cible: toNullableString(row.fields.table_cible) ?? "",
    record_id: toNullableNumber(row.fields.record_id) ?? 0,
    record_label: toNullableString(row.fields.record_label) ?? "",
    champ: toNullableString(row.fields.champ) ?? "",
    ancienne_valeur: toStringValue(row.fields.ancienne_valeur),
    nouvelle_valeur: toStringValue(row.fields.nouvelle_valeur)
  };
}
