import type {
  ProduitHUB,
  ProduitHUBDAEditFields,
  ProduitHUBEditFields,
  ProduitSDPC,
  ProduitSDPCOverlapFields,
  SourceFields,
  StatutMapping
} from "@hub/shared";

import type { ResolveConflictAction } from "../../../domain/usecases";
import { getFieldConflictState, parseSourceFields } from "../../../domain/usecases";
import {
  DAChoiceListField,
  DABoolField,
  DADictField,
  MODE_ECHANGE_OPTIONS,
  SENSIBILITE_OPTIONS,
  TECHNOS_OPTIONS,
  TYPE_DONNEES_OPTIONS
} from "../da/DAFormFields";
import type { HubDAForm } from "../da/DAFormFields";
import { FieldConflictBadge, HubSection } from "./FicheUI";

export type HubEditForm = Record<keyof ProduitHUBEditFields, string>;
export type ResolveConflictHandler = (
  fieldKey: keyof ProduitHUBEditFields,
  action: ResolveConflictAction
) => Promise<void>;

export type HubEditSectionProps = {
  daForm: HubDAForm;
  form: HubEditForm;
  hubData: ProduitHUB;
  isFetchingHub: boolean;
  isPatchingHub: boolean;
  isResolvingConflict: boolean;
  sdpcStatut: string | null;
  sdpcValues: Partial<ProduitSDPCOverlapFields>;
  sourceFields: SourceFields;
  statutMapping: StatutMapping[];
  onChange: (key: keyof ProduitHUBEditFields, value: string) => void;
  onChangeDa: (updates: Partial<HubDAForm>) => void;
  onResolveConflict: ResolveConflictHandler;
};

export const HUB_FIELD_LABELS: Array<{ key: keyof ProduitHUBEditFields; label: string }> = [
  { key: "statut", label: "Statut" },
  { key: "Contexte_projet", label: "Contexte projet" },
  { key: "Enjeux_projet", label: "Enjeux projet" },
  { key: "Acteurs_projet", label: "Acteurs projet" },
  { key: "Equipe_metier", label: "Équipe métier" },
  { key: "Product_manager", label: "Product manager" },
  { key: "Acteurs_metier_SI_applicatif", label: "Acteurs métier SI applicatif" },
  { key: "Product_owner", label: "Product owner" },
  { key: "Designer", label: "Designer" },
  { key: "Architecte_SI", label: "Architecte SI" },
  { key: "Developpeur", label: "Développeur" },
  { key: "Production", label: "Production" },
  { key: "Services_utilises", label: "Services utilisés" },
  { key: "Dependances_SI", label: "Dépendances SI" },
  { key: "Periode_standard", label: "Période standard" },
  { key: "Periode_critique", label: "Période critique" },
  { key: "Periode_charge", label: "Période de charge" },
  { key: "PDMA", label: "PDMA" },
  { key: "DMIA", label: "DMIA" },
  { key: "Impact_perte_donnees", label: "Impact perte de données" },
  { key: "Impact_defaillance", label: "Impact défaillance service" },
  { key: "Batchs", label: "Traitements automatisés" }
];

export const PRESENTATION_FIELDS: Array<keyof ProduitHUBEditFields> = ["Contexte_projet", "Enjeux_projet"];
export const ACTEURS_FIELDS: Array<keyof ProduitHUBEditFields> = [
  "Equipe_metier",
  "Product_manager",
  "Product_owner",
  "Acteurs_projet",
  "Acteurs_metier_SI_applicatif"
];
export const REALISATION_FIELDS: Array<keyof ProduitHUBEditFields> = [
  "Designer",
  "Architecte_SI",
  "Developpeur",
  "Production"
];
export const ARCHITECTURE_FIELDS: Array<keyof ProduitHUBEditFields> = [
  "Services_utilises",
  "Dependances_SI",
  "Periode_standard",
  "Periode_critique",
  "Periode_charge",
  "PDMA",
  "DMIA",
  "Impact_perte_donnees",
  "Impact_defaillance",
  "Batchs"
];
export const EDIT_PRESENTATION_FIELDS: Array<keyof ProduitHUBEditFields> = [
  "statut",
  ...PRESENTATION_FIELDS,
  "Acteurs_projet"
];
export const HUB_EDIT_FORM_ID = "hub-edit-form";
export const HUB_STATUT_OPTIONS = ["En construction", "En RUN", "En fin de vie", "Décommissionné"] as const;

export function labelOf(key: keyof ProduitHUBEditFields): string {
  return HUB_FIELD_LABELS.find((f) => f.key === key)?.label ?? key;
}

export function toHubForm(hubData: ProduitHUB | null): HubEditForm {
  return HUB_FIELD_LABELS.reduce((acc, { key }) => {
    acc[key] = hubData?.[key] ?? "";
    return acc;
  }, {} as HubEditForm);
}

export function toHubDAForm(hubData: ProduitHUB | null): HubDAForm {
  return {
    Type_donnees: hubData?.Type_donnees ?? [],
    Mode_echange: hubData?.Mode_echange ?? [],
    Sensibilite_donnees: hubData?.Sensibilite_donnees ?? [],
    Contient_fichiers: hubData?.Contient_fichiers ?? null,
    Besoin_DICT_Disponibilite: hubData?.Besoin_DICT_Disponibilite ?? null,
    Besoin_DICT_Integrite: hubData?.Besoin_DICT_Integrite ?? null,
    Besoin_DICT_Confidentialite: hubData?.Besoin_DICT_Confidentialite ?? null,
    Besoin_DICT_Tracabilite: hubData?.Besoin_DICT_Tracabilite ?? null,
    PCA: hubData?.PCA ?? null,
    PRA: hubData?.PRA ?? null,
    Technos: hubData?.Technos ?? []
  };
}

export function toDAPatchFields(daForm: HubDAForm): Partial<ProduitHUBDAEditFields> {
  return {
    Type_donnees: daForm.Type_donnees.length > 0 ? daForm.Type_donnees : null,
    Mode_echange: daForm.Mode_echange.length > 0 ? daForm.Mode_echange : null,
    Sensibilite_donnees: daForm.Sensibilite_donnees.length > 0 ? daForm.Sensibilite_donnees : null,
    Contient_fichiers: daForm.Contient_fichiers,
    Besoin_DICT_Disponibilite: daForm.Besoin_DICT_Disponibilite,
    Besoin_DICT_Integrite: daForm.Besoin_DICT_Integrite,
    Besoin_DICT_Confidentialite: daForm.Besoin_DICT_Confidentialite,
    Besoin_DICT_Tracabilite: daForm.Besoin_DICT_Tracabilite,
    PCA: daForm.PCA,
    PRA: daForm.PRA,
    Technos: daForm.Technos.length > 0 ? daForm.Technos : null
  };
}

export function toPatchFields(
  form: HubEditForm,
  hubData: ProduitHUB | null,
  sdpcData: ProduitSDPC | null
): Partial<ProduitHUBEditFields> {
  const sourceFields = parseSourceFields(hubData?.source_fields ?? null);
  const sdpcValues = sdpcData ?? {};

  return HUB_FIELD_LABELS.reduce<Partial<ProduitHUBEditFields>>((acc, { key }) => {
    if (hubData && key !== "statut") {
      const state = getFieldConflictState(key, hubData[key], sdpcValues, sourceFields);
      if (state.kind === "source-managed") return acc;
    }
    acc[key] = form[key].trim() || null;
    return acc;
  }, {});
}

export function HubInfoEditSection(props: HubEditSectionProps) {
  return <TextEditSection fields={EDIT_PRESENTATION_FIELDS} icon="file" title="Présentation" {...props} />;
}

export function HubEquipeEditSection(props: HubEditSectionProps) {
  return (
    <>
      <TextEditSection fields={ACTEURS_FIELDS} icon="users" title="Acteurs et responsabilités" {...props} />
      <TextEditSection fields={REALISATION_FIELDS} icon="edit" title="Réalisation / exploitation" {...props} />
    </>
  );
}

export function HubArchitectureEditSection(props: HubEditSectionProps) {
  const { daForm, isFetchingHub, isPatchingHub, isResolvingConflict, onChangeDa } = props;
  const disabled = isPatchingHub || isResolvingConflict || isFetchingHub;
  return (
    <>
      <TextEditSection fields={ARCHITECTURE_FIELDS} icon="file" title="Architecture" {...props} />
      <HubSection icon="file" title="Données et disponibilité">
        <div className="hub-edit-grid">
          <DAChoiceListField disabled={disabled} label="Type de données" options={TYPE_DONNEES_OPTIONS} value={daForm.Type_donnees} onChange={(v) => onChangeDa({ Type_donnees: v })} />
          <DAChoiceListField disabled={disabled} label="Mode d'échange" options={MODE_ECHANGE_OPTIONS} value={daForm.Mode_echange} onChange={(v) => onChangeDa({ Mode_echange: v })} />
          <DAChoiceListField disabled={disabled} label="Sensibilité des données" options={SENSIBILITE_OPTIONS} value={daForm.Sensibilite_donnees} onChange={(v) => onChangeDa({ Sensibilite_donnees: v })} />
          <DAChoiceListField disabled={disabled} label="Technologies" options={TECHNOS_OPTIONS} value={daForm.Technos} onChange={(v) => onChangeDa({ Technos: v })} />
          <DABoolField disabled={disabled} label="Contient des fichiers" value={daForm.Contient_fichiers} onChange={(v) => onChangeDa({ Contient_fichiers: v })} />
          <DABoolField disabled={disabled} label="PCA" value={daForm.PCA} onChange={(v) => onChangeDa({ PCA: v })} />
          <DABoolField disabled={disabled} label="PRA" value={daForm.PRA} onChange={(v) => onChangeDa({ PRA: v })} />
          <DADictField disabled={disabled} label="Disponibilité (1-4)" value={daForm.Besoin_DICT_Disponibilite} onChange={(v) => onChangeDa({ Besoin_DICT_Disponibilite: v })} />
          <DADictField disabled={disabled} label="Intégrité (1-4)" value={daForm.Besoin_DICT_Integrite} onChange={(v) => onChangeDa({ Besoin_DICT_Integrite: v })} />
          <DADictField disabled={disabled} label="Confidentialité (1-4)" value={daForm.Besoin_DICT_Confidentialite} onChange={(v) => onChangeDa({ Besoin_DICT_Confidentialite: v })} />
          <DADictField disabled={disabled} label="Traçabilité (1-4)" value={daForm.Besoin_DICT_Tracabilite} onChange={(v) => onChangeDa({ Besoin_DICT_Tracabilite: v })} />
        </div>
      </HubSection>
    </>
  );
}

export function HubEditForm(props: HubEditSectionProps) {
  return (
    <>
      <HubInfoEditSection {...props} />
      <HubEquipeEditSection {...props} />
      <HubArchitectureEditSection {...props} />
    </>
  );
}

function TextEditSection({
  fields,
  icon,
  title,
  ...props
}: HubEditSectionProps & { fields: Array<keyof ProduitHUBEditFields>; icon: string; title: string }) {
  return (
    <HubSection icon={icon} title={title}>
      <div className="hub-edit-grid">{fields.map((field) => renderField(field, props))}</div>
    </HubSection>
  );
}

function renderField(key: keyof ProduitHUBEditFields, props: HubEditSectionProps) {
  const { form, hubData, isFetchingHub, isPatchingHub, isResolvingConflict, sdpcStatut, sdpcValues, sourceFields, statutMapping, onChange, onResolveConflict } = props;
  const state = getFieldConflictState(key, hubData[key], sdpcValues, sourceFields);
  const isSourceOwned = (state.kind === "source-managed" || state.kind === "conflict") && key !== "statut";
  const isLocked = isPatchingHub || isResolvingConflict || isFetchingHub || isSourceOwned;
  const statutSuggestion =
    key === "statut" && (state.kind === "source-managed" || !form.statut)
      ? statutMapping.find((entry) => entry.statut_source === sdpcStatut)?.statut_hub_suggere ?? null
      : null;

  return (
    <div className="fr-input-group" key={key}>
      <label className="fr-label hub-form-label" htmlFor={`hub-field-${key}`}>
        <span>{labelOf(key)}</span>
        <FieldConflictBadge state={key !== "statut" ? state : { kind: "ok" }} />
      </label>
      {key === "statut" ? (
        <>
          <select className="fr-select" disabled={isLocked} id={`hub-field-${key}`} value={form[key]} onChange={(event) => onChange(key, event.target.value)}>
            <option value="">Non renseigné</option>
            {HUB_STATUT_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          {statutSuggestion ? <button className="fr-badge fr-badge--blue-cumulus hub-suggestion-badge" disabled={isLocked} type="button" onClick={() => onChange("statut", statutSuggestion)}>Suggestion : {statutSuggestion}</button> : null}
        </>
      ) : (
        <input className="fr-input" disabled={isLocked} id={`hub-field-${key}`} type="text" value={form[key]} onChange={(event) => onChange(key, event.target.value)} />
      )}
      {isSourceOwned ? (
        <div className="hub-field-actions">
          <button className="hub-btn hub-btn-ghost" disabled={isPatchingHub || isResolvingConflict || isFetchingHub} type="button" onClick={() => void onResolveConflict(key, "keep")}>Prendre la main</button>
          {state.kind === "conflict" ? <button className="hub-btn hub-btn-ghost" disabled={isPatchingHub || isResolvingConflict || isFetchingHub} type="button" onClick={() => void onResolveConflict(key, "take")}>Adopter : {formatNullableValue(state.sourceValue)}</button> : null}
        </div>
      ) : null}
      {isSourceOwned && state.kind === "conflict" ? <p className="fr-hint-text">{state.sourceName} : {formatNullableValue(state.sourceValue)}</p> : null}
    </div>
  );
}

function formatNullableValue(value: string | null): string {
  return value ?? "Non renseigné";
}
