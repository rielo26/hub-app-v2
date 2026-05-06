import type {
  HistoriqueEntry,
  Produit,
  ProduitHUB,
  ProduitHUBEditFields,
  ProduitSDPC,
  ProduitSDPCOverlapFields,
  SourceFields
} from "@hub/shared";

import type {
  IHistoriqueRepository,
  IProduitHUBRepository,
  IProduitRepository,
  IProduitSDPCRepository
} from "../repositories";

export type ResolveConflictAction = "keep" | "take";

export class ProduitUseCase {
  constructor(
    private readonly produitRepository: IProduitRepository,
    private readonly produitHUBRepository: IProduitHUBRepository,
    private readonly produitSDPCRepository: IProduitSDPCRepository,
    private readonly historiqueRepository: IHistoriqueRepository
  ) {}

  listProduits(): Promise<Produit[]> {
    return this.produitRepository.getAll();
  }

  getProduit(id: string): Promise<Produit | null> {
    return this.produitRepository.getById(id);
  }

  getHUBFields(hubId: number): Promise<ProduitHUB | null> {
    return this.produitHUBRepository.getByHubId(hubId);
  }

  patchHUBFields(hubId: number, fields: Partial<ProduitHUBEditFields>): Promise<void> {
    return this.produitHUBRepository.patch(hubId, fields);
  }

  getSDPCFields(sdpcId: number): Promise<ProduitSDPC | null> {
    return this.produitSDPCRepository.getBySdpcId(sdpcId);
  }

  getHistorique(hubId: number): Promise<HistoriqueEntry[]> {
    return this.historiqueRepository.getForHUBProduct(hubId);
  }

  async resolveConflict(
    hubId: number,
    fieldKey: keyof ProduitHUBEditFields,
    action: ResolveConflictAction,
    sourceFields: SourceFields
  ): Promise<void> {
    if (action === "keep") {
      const nextSourceFields = { ...sourceFields };
      delete nextSourceFields[fieldKey];

      await this.produitHUBRepository.patch(hubId, {
        source_fields: JSON.stringify(nextSourceFields)
      });
      return;
    }

    const hubData = await this.getHUBFields(hubId);
    if (!hubData?.ref_sdpc) {
      throw new Error("Reference SDPC indisponible pour ce produit HUB.");
    }

    const sdpcData = await this.getSDPCFields(hubData.ref_sdpc);
    if (!sdpcData) {
      throw new Error("Donnees SDPC indisponibles pour resoudre le conflit.");
    }

    const sdpcFieldKey = fieldKey as keyof ProduitSDPCOverlapFields;
    const sourceValue = Object.prototype.hasOwnProperty.call(sdpcData, sdpcFieldKey)
      ? sdpcData[sdpcFieldKey]
      : null;

    await this.produitHUBRepository.patch(hubId, {
      [fieldKey]: sourceValue
    });
  }
}
