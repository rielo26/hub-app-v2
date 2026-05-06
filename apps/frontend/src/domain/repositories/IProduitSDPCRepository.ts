import type { ProduitSDPC } from "@hub/shared";

export interface IProduitSDPCRepository {
  getBySdpcId(sdpcId: number): Promise<ProduitSDPC | null>;
}
