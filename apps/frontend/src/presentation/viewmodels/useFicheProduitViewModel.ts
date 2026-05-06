import type { ProduitHUBEditFields, StatutMapping } from "@hub/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { produitUseCase } from "../../data/di";
import type { ResolveConflictAction } from "../../domain/usecases";
import { parseSourceFields } from "../../domain/usecases";

export function useFicheProduitViewModel(id: string | undefined) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["produit", id],
    queryFn: () => (id ? produitUseCase.getProduit(id) : Promise.resolve(null)),
    enabled: Boolean(id)
  });
  const hubId = query.data?.hubId;
  const hubQuery = useQuery({
    queryKey: ["hub-produit", hubId],
    queryFn: () => (hubId ? produitUseCase.getHUBFields(hubId) : Promise.resolve(null)),
    enabled: Boolean(hubId)
  });
  const historiqueQuery = useQuery({
    queryKey: ["historique", hubId],
    queryFn: () => (hubId ? produitUseCase.getHistorique(hubId) : Promise.resolve([])),
    enabled: Boolean(hubId)
  });
  const sdpcId = query.data?.sdpcId;
  const sdpcQuery = useQuery({
    queryKey: ["produit-sdpc", sdpcId],
    queryFn: () => (sdpcId ? produitUseCase.getSDPCFields(sdpcId) : Promise.resolve(null)),
    enabled: Boolean(sdpcId)
  });
  const statutMappingQuery = useQuery({
    queryKey: ["statut-mapping"],
    queryFn: fetchStatutMapping,
    staleTime: 5 * 60 * 1000
  });
  const patchMutation = useMutation({
    mutationFn: (fields: Partial<ProduitHUBEditFields>) => {
      if (!hubId) {
        throw new Error("Identifiant HUB indisponible.");
      }

      return produitUseCase.patchHUBFields(hubId, fields);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["produits"] }),
        queryClient.invalidateQueries({ queryKey: ["produit", id] }),
        queryClient.invalidateQueries({ queryKey: ["hub-produit", hubId] }),
        queryClient.invalidateQueries({ queryKey: ["historique", hubId] })
      ]);
    }
  });
  const resolveConflictMutation = useMutation({
    mutationFn: ({
      action,
      fieldKey
    }: {
      action: ResolveConflictAction;
      fieldKey: keyof ProduitHUBEditFields;
    }) => {
      if (!hubId || !hubQuery.data) {
        throw new Error("Donnees HUB indisponibles.");
      }

      return produitUseCase.resolveConflict(
        hubId,
        fieldKey,
        action,
        parseSourceFields(hubQuery.data.source_fields)
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["produit", id] }),
        queryClient.invalidateQueries({ queryKey: ["hub-produit", hubId] }),
        queryClient.invalidateQueries({ queryKey: ["produit-sdpc", sdpcId] }),
        queryClient.invalidateQueries({ queryKey: ["historique", hubId] }),
        queryClient.invalidateQueries({ queryKey: ["produits"] })
      ]);
    }
  });

  return {
    produit: query.data ?? null,
    hubData: hubQuery.data ?? null,
    historique: historiqueQuery.data ?? [],
    sdpcData: sdpcQuery.data ?? null,
    statutMapping: statutMappingQuery.data ?? [],
    isLoading: query.isLoading,
    isFetchingHub: hubQuery.isFetching,
    isLoadingHub: hubQuery.isLoading,
    isLoadingHistorique: historiqueQuery.isLoading,
    isLoadingSdpc: sdpcQuery.isLoading,
    isPatchingHub: patchMutation.isPending,
    isResolvingConflict: resolveConflictMutation.isPending,
    error: query.error,
    hubError: hubQuery.error,
    historiqueError: historiqueQuery.error,
    sdpcError: sdpcQuery.error,
    statutMappingError: statutMappingQuery.error,
    patchHubError: patchMutation.error,
    resolveConflictError: resolveConflictMutation.error,
    patchHub: (fields: Partial<ProduitHUBEditFields>) => patchMutation.mutateAsync(fields),
    resolveConflict: (fieldKey: keyof ProduitHUBEditFields, action: ResolveConflictAction) =>
      resolveConflictMutation.mutateAsync({ fieldKey, action })
  };
}

async function fetchStatutMapping(): Promise<StatutMapping[]> {
  const response = await fetch("/api/statut-mapping", {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Erreur de chargement du mapping statut : HTTP ${response.status}`);
  }

  const payload = (await response.json()) as unknown;
  return Array.isArray(payload) ? (payload as StatutMapping[]) : [];
}
