import type { HistoriqueEntry } from "@hub/shared";

export interface IHistoriqueRepository {
  getForHUBProduct(hubId: number): Promise<HistoriqueEntry[]>;
}
