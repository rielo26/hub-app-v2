import type { ProduitHUB } from "@hub/shared";

import type { IProduitHUBRepository, ProduitHUBPatchFields } from "../../domain/repositories";
import { GristApiClient } from "../api";
import { gristRowToProduitHUB } from "../mappers";

const HUB_PRODUCT_RESOURCE = "hub-produits";

type HubProductApiResponse = ProduitHUB | { id: number; fields: Record<string, unknown> };

export class GristProduitHUBRepository implements IProduitHUBRepository {
  constructor(
    private readonly client = new GristApiClient(),
    private readonly apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ""
  ) {}

  async getByHubId(hubId: number): Promise<ProduitHUB | null> {
    const response = await fetch(`${this.apiBaseUrl}/api/${HUB_PRODUCT_RESOURCE}/${hubId}`, {
      headers: {
        Accept: "application/json"
      }
    });

    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`API request failed for HUB product ${hubId}: HTTP ${response.status}`);
    }

    const payload = (await response.json()) as HubProductApiResponse | null;
    if (!payload) return null;

    if ("fields" in payload) {
      return gristRowToProduitHUB(payload);
    }

    return payload;
  }

  async patch(hubId: number, fields: ProduitHUBPatchFields): Promise<void> {
    await this.client.patch(HUB_PRODUCT_RESOURCE, hubId, fields);
  }
}
