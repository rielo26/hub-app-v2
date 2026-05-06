export const paths = {
  home: "/",
  produits: "/produits",
  produitDetail: "/produits/:id",
  produitDetailHref: (id: string) => `/produits/${encodeURIComponent(id)}`
} as const;
