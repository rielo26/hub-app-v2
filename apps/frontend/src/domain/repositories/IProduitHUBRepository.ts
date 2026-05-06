import type { ProduitHUB, ProduitHUBEditFields } from "@hub/shared";

export type ProduitHUBPatchFields = Partial<ProduitHUBEditFields> & {
  source_fields?: string | null;
};

export interface IProduitHUBRepository {
  getByHubId(hubId: number): Promise<ProduitHUB | null>;
  patch(hubId: number, fields: ProduitHUBPatchFields): Promise<void>;
}
