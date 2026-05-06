export type HubDAForm = {
  Type_donnees: string[];
  Mode_echange: string[];
  Sensibilite_donnees: string[];
  Contient_fichiers: boolean | null;
  Besoin_DICT_Disponibilite: number | null;
  Besoin_DICT_Integrite: number | null;
  Besoin_DICT_Confidentialite: number | null;
  Besoin_DICT_Tracabilite: number | null;
  PCA: boolean | null;
  PRA: boolean | null;
  Technos: string[];
};

export const TYPE_DONNEES_OPTIONS = ["Maître", "Référentiel", "Échangé", "Présenté"] as const;
export const MODE_ECHANGE_OPTIONS = ["Maître", "Référentiel", "Échangé", "Présenté"] as const;
export const SENSIBILITE_OPTIONS = ["Public", "Interne", "Confidentiel", "Secret"] as const;
export const TECHNOS_OPTIONS = ["Web", "API REST", "Batch", "ETL", "BDD", "Messaging", "Fichier", "Service"] as const;
export const DICT_OPTIONS = [1, 2, 3, 4] as const;

export function DAChoiceListField({
  disabled,
  label,
  options,
  value,
  onChange
}: {
  disabled: boolean;
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  function toggle(option: string) {
    if (value.includes(option)) {
      onChange(value.filter((v) => v !== option));
    } else {
      onChange([...value, option]);
    }
  }

  return (
    <div className="fr-input-group">
      <label className="fr-label hub-form-label">{label}</label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {options.map((option) => (
          <button
            key={option}
            className={`fr-badge${value.includes(option) ? " fr-badge--blue-cumulus" : ""}`}
            disabled={disabled}
            style={{
              cursor: disabled ? "default" : "pointer",
              border: "1px solid #ccc",
              background: value.includes(option) ? undefined : "#f5f5f5"
            }}
            type="button"
            onClick={() => toggle(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export function DABoolField({
  disabled,
  label,
  value,
  onChange
}: {
  disabled: boolean;
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}) {
  return (
    <div className="fr-input-group">
      <label className="fr-label hub-form-label">{label}</label>
      <div className="fr-radio-group" style={{ display: "flex", gap: 12, marginTop: 4 }}>
        {([null, true, false] as const).map((option) => {
          const id = `${label}-${String(option)}`;
          const labelText = option === null ? "Non renseigné" : option ? "Oui" : "Non";
          return (
            <div key={String(option)} className="fr-radio-group" style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <input
                checked={value === option}
                disabled={disabled}
                id={id}
                name={label}
                type="radio"
                onChange={() => onChange(option)}
              />
              <label htmlFor={id}>{labelText}</label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DADictField({
  disabled,
  label,
  value,
  onChange
}: {
  disabled: boolean;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div className="fr-input-group">
      <label className="fr-label hub-form-label" htmlFor={`dict-${label}`}>{label}</label>
      <select
        className="fr-select"
        disabled={disabled}
        id={`dict-${label}`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      >
        <option value="">Non renseigné</option>
        {DICT_OPTIONS.map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
    </div>
  );
}
