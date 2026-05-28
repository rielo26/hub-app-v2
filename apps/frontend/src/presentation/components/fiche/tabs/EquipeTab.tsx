import type { FieldDiff, Produit } from "@hub/shared";

import { Field } from "../Field";
import type { FieldEntry } from "../Field";
import { Section } from "../Section";
import { HUB_EDIT_FORM_ID } from "./InfoEdit";

function toEntry(diff: FieldDiff | undefined, fallback: string | null): FieldEntry {
  if (diff) {
    return { hub: diff.hub, sdpc: diff.sdpc, source: diff.source === "SDPC" ? "SDPC" : null, conflict: diff.conflict };
  }
  return { hub: fallback, sdpc: null, source: null, conflict: false };
}

type ProduitWithDiff = Produit & { conflictDiff?: Record<string, FieldDiff> };

export function EquipeTab({
  isEditing,
  produit,
  onResolveField,
  onSubmit
}: {
  isEditing: boolean;
  produit: ProduitWithDiff;
  onResolveField?: (key: string, winner: "hub" | "sdpc") => void;
  onSubmit: (formData: FormData) => void;
}) {
  const diff = produit.conflictDiff ?? {};

  if (isEditing) {
    return (
      <form
        className="hf-form"
        id={HUB_EDIT_FORM_ID}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget));
        }}
      >
        <label>Équipe métier<input name="Equipe_metier" defaultValue={produit.equipeMetier ?? ""} /></label>
        <label>Product manager<input name="Product_manager" defaultValue={produit.productManager ?? ""} /></label>
        <label>Product owner<input name="Product_owner" defaultValue={produit.productOwner ?? ""} /></label>
        <label>Designer<input name="Designer" defaultValue={produit.designer ?? ""} /></label>
        <label>Architecte SI<input name="Architecte_SI" defaultValue={produit.architecteSI ?? ""} /></label>
        <label>Développeur<input name="Developpeur" defaultValue={produit.developpeur ?? ""} /></label>
        <label>Production<input name="Production" defaultValue={produit.production ?? ""} /></label>
        <label>
          Acteurs métier SI applicatif
          <textarea name="Acteurs_metier_SI_applicatif" defaultValue={produit.acteursMetierSI ?? ""} rows={3} />
        </label>
      </form>
    );
  }

  return (
    <Section title="Acteurs et responsabilités">
      <div className="hf-field-grid">
        <Field label="Équipe métier" entry={toEntry(diff["Equipe_metier"], produit.equipeMetier)} fieldKey="Equipe_metier" onResolve={onResolveField} >
          {produit.equipeMetier ?? "Non renseigné"}
        </Field>
        <Field label="Product manager" entry={toEntry(diff["Product_manager"], produit.productManager)} fieldKey="Product_manager" onResolve={onResolveField}>
          {produit.productManager ?? "Non renseigné"}
        </Field>
        <Field label="Product owner">{produit.productOwner ?? "Non renseigné"}</Field>
        <Field label="Designer">{produit.designer ?? "Non renseigné"}</Field>
        <Field label="Architecte SI">{produit.architecteSI ?? "Non renseigné"}</Field>
        <Field label="Développeur">{produit.developpeur ?? "Non renseigné"}</Field>
        <Field label="Production">{produit.production ?? "Non renseigné"}</Field>
        <Field label="Acteurs métier SI applicatif">{produit.acteursMetierSI ?? "Non renseigné"}</Field>
      </div>
    </Section>
  );
}

function formatValue(value: string | null): string {
  return value ?? "Non renseigné";
}
