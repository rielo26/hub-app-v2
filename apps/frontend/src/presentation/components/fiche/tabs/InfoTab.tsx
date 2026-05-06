import type { Produit } from "@hub/shared";

import { Field } from "../Field";
import type { FieldEntry } from "../Field";
import { Section } from "../Section";

type ProduitWithFields = Produit & {
  fields?: Record<string, FieldEntry>;
};

const KEYS = [
  { key: "contexte", label: "Contexte projet" },
  { key: "objectif", label: "Objectifs projet" },
  { key: "enjeux", label: "Enjeux projet" },
  { key: "acteursProjet", label: "Acteurs projet" }
];

export function InfoTab({
  produit,
  onResolveField
}: {
  produit: ProduitWithFields;
  onResolveField?: (key: string, winner: "hub" | "sdpc") => void;
}) {
  return (
    <Section title="Informations produit">
      <div className="hf-field-grid">
        {KEYS.map(({ key, label }) => (
          <Field
            key={key}
            entry={produit.fields?.[key]}
            fieldKey={key}
            label={label}
            onResolve={onResolveField}
          >
            {formatFallback(produit, key)}
          </Field>
        ))}
      </div>
    </Section>
  );
}

function formatFallback(produit: Produit, key: string): string {
  if (key === "contexte") return produit.contexte ?? "Non renseigné";
  if (key === "objectif") return produit.objectif ?? "Non renseigné";
  if (key === "enjeux") return produit.enjeux ?? "Non renseigné";
  if (key === "acteursProjet") return produit.acteurs ?? "Non renseigné";
  return "Non renseigné";
}
