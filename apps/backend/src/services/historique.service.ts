import type { HistoriqueEntry } from "@hub/shared";

import { GristService } from "./grist.service.js";

const HISTORIQUE_TABLE_ID = "HISTORIQUE";
const HISTORIQUE_ACTION = "MODIFICATION";
const HISTORIQUE_TARGET_TABLE = "HUB_Catalogue_Produits";

type Logger = {
  warn: (payload: unknown, message?: string) => void;
};

export class HistoriqueService {
  constructor(
    private readonly gristService: GristService,
    private readonly logger?: Logger
  ) {}

  async logPatch(
    hubId: number,
    recordLabel: string,
    auteur: string,
    oldFields: Record<string, unknown>,
    newFields: Record<string, unknown>
  ): Promise<void> {
    const date = Math.floor(Date.now() / 1000);
    const entries: HistoriqueEntry[] = Object.entries(newFields).flatMap(([champ, newValue]) => {
      const oldValue = oldFields[champ];

      if (oldValue === newValue) {
        return [];
      }

      return [
        {
          date,
          auteur,
          action: HISTORIQUE_ACTION,
          table_cible: HISTORIQUE_TARGET_TABLE,
          record_id: hubId,
          record_label: recordLabel,
          champ,
          ancienne_valeur: String(oldValue ?? ""),
          nouvelle_valeur: String(newValue ?? "")
        }
      ];
    });

    if (entries.length === 0) {
      return;
    }

    try {
      const records: Array<Record<string, unknown>> = entries.map((entry) => ({ ...entry }));
      await this.gristService.addRecords(HISTORIQUE_TABLE_ID, records);
    } catch (error) {
      if (this.logger) {
        this.logger.warn({ error, hubId }, "Unable to write HUB patch history");
        return;
      }

      console.warn("Unable to write HUB patch history", { error, hubId });
    }
  }
}
