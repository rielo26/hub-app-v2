import type { Produit } from "@hub/shared";

import { Field } from "../Field";
import { Section } from "../Section";
import { HUB_EDIT_FORM_ID } from "./InfoEdit";

export function EquipeTab({
  isEditing,
  produit,
  onSubmit
}: {
  isEditing: boolean;
  produit: Produit;
  onSubmit: (formData: FormData) => void;
}) {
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
        <Field label="Équipe métier">{formatValue(produit.equipeMetier)}</Field>
        <Field label="Product manager">{formatValue(produit.productManager)}</Field>
        <Field label="Product owner">{formatValue(produit.productOwner)}</Field>
        <Field label="Designer">{formatValue(produit.designer)}</Field>
        <Field label="Architecte SI">{formatValue(produit.architecteSI)}</Field>
        <Field label="Développeur">{formatValue(produit.developpeur)}</Field>
        <Field label="Production">{formatValue(produit.production)}</Field>
        <Field label="Acteurs métier SI applicatif">{formatValue(produit.acteursMetierSI)}</Field>
      </div>
    </Section>
  );
}

function formatValue(value: string | null): string {
  return value ?? "Non renseigné";
}
