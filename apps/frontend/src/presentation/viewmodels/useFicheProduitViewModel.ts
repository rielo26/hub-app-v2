import type { Produit, ProduitHUBEditFields, StatutMapping } from "@hub/shared";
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
    onMutate: async (fields) => {
      await queryClient.cancelQueries({ queryKey: ["produit", id] });

      const previousProduit = queryClient.getQueryData<Produit | null>(["produit", id]);

      queryClient.setQueryData<Produit | null>(["produit", id], (current) =>
        current ? applyHubPatchToProduit(current, fields) : current
      );

      return { previousProduit };
    },
    onError: (_error, _fields, context) => {
      if (context?.previousProduit !== undefined) {
        queryClient.setQueryData(["produit", id], context.previousProduit);
      }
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
    onResolveField: (_key: string, _winner: "hub" | "sdpc") => {
      console.log("TODO resolveField", _key, _winner);
    },
    onResolveAll: (_winner: "hub" | "sdpc") => {
      console.log("TODO resolveAll", _winner);
    },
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

function applyHubPatchToProduit(produit: Produit, fields: Partial<ProduitHUBEditFields>): Produit {
  const next = { ...produit };

  if ("statut" in fields) next.statut = fields.statut ?? null;
  if ("Contexte_projet" in fields) next.contexte = fields.Contexte_projet ?? null;
  if ("Enjeux_projet" in fields) next.enjeux = fields.Enjeux_projet ?? null;
  if ("Acteurs_projet" in fields) next.acteurs = fields.Acteurs_projet ?? null;
  if ("Equipe_metier" in fields) next.equipeMetier = fields.Equipe_metier ?? null;
  if ("Product_manager" in fields) next.productManager = fields.Product_manager ?? null;
  if ("Acteurs_metier_SI_applicatif" in fields) {
    next.acteursMetierSI = fields.Acteurs_metier_SI_applicatif ?? null;
  }
  if ("Product_owner" in fields) next.productOwner = fields.Product_owner ?? null;
  if ("Designer" in fields) next.designer = fields.Designer ?? null;
  if ("Architecte_SI" in fields) next.architecteSI = fields.Architecte_SI ?? null;
  if ("Developpeur" in fields) next.developpeur = fields.Developpeur ?? null;
  if ("Production" in fields) next.production = fields.Production ?? null;

  return next;
}
