import type { Produit } from "@hub/shared";

import type { IProduitRepository } from "../../domain/repositories";
import { GristApiClient } from "../api";
import { gristRowToProduit } from "../mappers";

const PRODUCT_TABLE_ID = "VUE_FICHE_Produit";
const PRODUCT_RESOURCE = "produits";

export class GristProduitRepository implements IProduitRepository {
  constructor(
    private readonly client = new GristApiClient(),
    private readonly apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ""
  ) {}

  async getAll(): Promise<Produit[]> {
    const rows = await this.client.getRecords<Record<string, unknown>>(PRODUCT_TABLE_ID);
    return rows.map(gristRowToProduit);
  }

  async getById(id: string): Promise<Produit | null> {
    const response = await fetch(`${this.apiBaseUrl}/api/${PRODUCT_RESOURCE}/${encodeURIComponent(id)}`, {
      headers: {
        Accept: "application/json"
      }
    });

    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`API request failed for product ${id}: HTTP ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    return payload && typeof payload === "object" && "fields" in payload
      ? gristRowToProduit(payload as { id: number; fields: Record<string, unknown>; conflictDiff?: Record<string, unknown> })
      : null;
  }
}
