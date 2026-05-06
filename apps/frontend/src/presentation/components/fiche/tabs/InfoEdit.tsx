import type { Produit } from "@hub/shared";

export const HUB_EDIT_FORM_ID = "hub-edit-form";

const STATUTS = ["En RUN", "En construction", "En fin de vie", "Décommissionné"];
const FIELDS = [
  { label: "Contexte projet", name: "Contexte_projet", rows: 4 },
  { label: "Enjeux projet", name: "Enjeux_projet", rows: 4 },
  { label: "Acteurs projet", name: "Acteurs_projet", rows: 3 }
] as const;

export function InfoEdit({ produit, onSubmit }: { produit: Produit; onSubmit: (formData: FormData) => void }) {
  return (
    <form
      className="hf-form"
      id={HUB_EDIT_FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
    >
      <label>
        Statut
        <select name="statut" defaultValue={produit.statut ?? ""}>
          <option value="">— Non renseigné —</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      {FIELDS.map((field) => (
        <label key={field.name}>
          {field.label}
          <textarea name={field.name} defaultValue={defaultValueFor(produit, field.name)} rows={field.rows} />
        </label>
      ))}
    </form>
  );
}

function defaultValueFor(produit: Produit, name: (typeof FIELDS)[number]["name"]): string {
  if (name === "Contexte_projet") return produit.contexte ?? "";
  if (name === "Enjeux_projet") return produit.enjeux ?? "";
  return produit.acteurs ?? "";
}
