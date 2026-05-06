import type { GristRow } from "@hub/shared";

export class GristApiClient {
  constructor(private readonly apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "") {}

  async getRecords<TFields extends Record<string, unknown>>(
    tableId: string
  ): Promise<Array<GristRow<TFields>>> {
    const resource = this.resolveResource(tableId);
    const response = await fetch(`${this.apiBaseUrl}/api/${resource}`, {
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed for ${tableId}: HTTP ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    return Array.isArray(payload) ? (payload as Array<GristRow<TFields>>) : [];
  }

  async patch(
    resource: string,
    id: number,
    fields: Record<string, unknown>
  ): Promise<void> {
    const response = await fetch(`${this.apiBaseUrl}/api/${resource}/${id}`, {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(fields)
    });

    if (!response.ok) {
      throw new Error(`API patch failed for ${resource}:${id}: HTTP ${response.status}`);
    }
  }

  private resolveResource(tableId: string): string {
    if (tableId === "VUE_FICHE_Produit") return "produits";
    if (tableId === "HUB_Catalogue_Produits") return "produits";
    return tableId.toLowerCase();
  }
}
