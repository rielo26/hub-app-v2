import { useQuery } from "@tanstack/react-query";

import { produitUseCase } from "../../data/di";

export function useProduitsViewModel() {
  const query = useQuery({
    queryKey: ["produits"],
    queryFn: () => produitUseCase.listProduits()
  });

  return {
    produits: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error
  };
}
