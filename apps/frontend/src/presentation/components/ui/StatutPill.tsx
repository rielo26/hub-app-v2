const STATUT_CLASS_BY_LABEL: Record<string, string> = {
  "En RUN": "hb-pill--prod",
  "En construction": "hb-pill--cours",
  "En fin de vie": "hb-pill--decom",
  "Décommissionné": "hb-pill--decom"
};

export function StatutPill({ statut }: { statut: string | null }) {
  const label = statut ?? "Non renseigné";
  const className = STATUT_CLASS_BY_LABEL[label] ?? "hb-pill--neutral";

  return <span className={`hb-pill ${className}`}>{label}</span>;
}
