import type { ProduitSDPC } from "@hub/shared";

import type { IProduitSDPCRepository } from "../../domain/repositories";
import { gristRowToProduitSDPC } from "../mappers";

const SDPC_PRODUCT_RESOURCE = "sdpc-produits";

type SdpcProductApiResponse = ProduitSDPC | { id: number; fields: Record<string, unknown> };

export class GristProduitSDPCRepository implements IProduitSDPCRepository {
  constructor(private readonly apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "") {}

  async getBySdpcId(sdpcId: number): Promise<ProduitSDPC | null> {
    const response = await fetch(`${this.apiBaseUrl}/api/${SDPC_PRODUCT_RESOURCE}/${sdpcId}`, {
      headers: {
        Accept: "application/json"
      }
    });

    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`API request failed for SDPC product ${sdpcId}: HTTP ${response.status}`);
    }

    const payload = (await response.json()) as SdpcProductApiResponse | null;
    if (!payload) return null;

    if ("fields" in payload) {
      return gristRowToProduitSDPC(payload);
    }

    return payload;
  }
}
