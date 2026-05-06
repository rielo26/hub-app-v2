import type { Produit } from "@hub/shared";

export interface IProduitRepository {
  getAll(): Promise<Produit[]>;
  getById(id: string): Promise<Produit | null>;
}
