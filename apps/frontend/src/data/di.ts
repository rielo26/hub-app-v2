import { ProduitUseCase } from "../domain/usecases";
import {
  GristHistoriqueRepository,
  GristProduitHUBRepository,
  GristProduitRepository,
  GristProduitSDPCRepository
} from "./repositories";

const historiqueRepository = new GristHistoriqueRepository();
const produitHUBRepository = new GristProduitHUBRepository();
const produitRepository = new GristProduitRepository();
const produitSDPCRepository = new GristProduitSDPCRepository();

export const produitUseCase = new ProduitUseCase(
  produitRepository,
  produitHUBRepository,
  produitSDPCRepository,
  historiqueRepository
);
