import type { Produit } from "@hub/shared";

import { SourcePill } from "../ui/SourcePill";
import { StatutPill } from "../ui/StatutPill";

type ProduitCardProps = {
  produit: Produit;
  onOpen: (id: number | string) => void;
};

export function ProduitCard({ produit, onOpen }: ProduitCardProps) {
  return (
    <button className="hb-product-card" type="button" onClick={() => onOpen(produit.id)}>
      <span className="hb-product-card-top">
        <StatutPill statut={produit.statut} />
        {!produit.statutValide ? <SourcePill source={produit.source ?? "Métier"} /> : null}
      </span>

      <span className="hb-product-card-title">{produit.nom}</span>

      <span className="hb-product-card-desc">
        {produit.contexte ?? "Aucun contexte renseigné."}
      </span>

      <span className="hb-product-card-meta">
        {produit.equipeMetier ? <span>{produit.equipeMetier}</span> : null}
        {produit.productManager ? <span>{produit.productManager}</span> : null}
      </span>

      {produit.technos && produit.technos.length > 0 ? (
        <span className="hb-product-card-tags">
          {produit.technos.slice(0, 3).map((techno) => (
            <span key={techno}>{techno}</span>
          ))}
        </span>
      ) : null}
    </button>
  );
}
