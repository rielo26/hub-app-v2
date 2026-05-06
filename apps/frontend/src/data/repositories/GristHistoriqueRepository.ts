import type { HistoriqueEntry } from "@hub/shared";

import type { IHistoriqueRepository } from "../../domain/repositories";

const HISTORIQUE_RESOURCE = "historique";
const HISTORIQUE_TARGET_TABLE = "HUB_Catalogue_Produits";

export class GristHistoriqueRepository implements IHistoriqueRepository {
  constructor(private readonly apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "") {}

  async getForHUBProduct(hubId: number): Promise<HistoriqueEntry[]> {
    const params = new URLSearchParams({
      record_id: String(hubId),
      table_cible: HISTORIQUE_TARGET_TABLE
    });
    const response = await fetch(`${this.apiBaseUrl}/api/${HISTORIQUE_RESOURCE}?${params.toString()}`, {
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed for history ${hubId}: HTTP ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    return Array.isArray(payload) ? (payload as HistoriqueEntry[]) : [];
  }
}
