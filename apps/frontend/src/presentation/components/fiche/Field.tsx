import type { ReactNode } from "react";

export type FieldEntry = {
  hub: string | null;
  sdpc: string | null;
  source: "SDPC" | null;
  conflict: boolean;
  lock?: "locked" | "source-priority" | "hub-master";
};

type FieldProps = {
  children?: ReactNode;
  entry?: FieldEntry;
  fieldKey?: string;
  label: string;
  onResolve?: (key: string, winner: "hub" | "sdpc") => void;
};

export function Field({ children, entry, fieldKey, label, onResolve }: FieldProps) {
  if (!entry) {
    return (
      <div className="hf-field">
        <div className="hf-field-label">{label}</div>
        <div className="hf-field-value">{children}</div>
      </div>
    );
  }

  if (entry.conflict) {
    return (
      <div className="hf-field hf-field--conflict">
        <div className="hf-field-label">
          {label}
          <span className="hf-source-pill hf-source-pill--conflict">Conflit</span>
        </div>
        <div className="hf-conflict-grid">
          <ConflictValue
            label="HUB"
            value={entry.hub}
            onChoose={fieldKey && onResolve ? () => onResolve(fieldKey, "hub") : undefined}
          />
          <ConflictValue
            label="SDPC"
            value={entry.sdpc}
            onChoose={fieldKey && onResolve ? () => onResolve(fieldKey, "sdpc") : undefined}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="hf-field">
      <div className="hf-field-label">
        {label}
        {entry.source ? <span className="hf-source-pill">{entry.source}</span> : null}
      </div>
      <div className="hf-field-value">{formatValue(entry.hub ?? entry.sdpc)}</div>
    </div>
  );
}

function ConflictValue({
  label,
  value,
  onChoose
}: {
  label: string;
  value: string | null;
  onChoose?: () => void;
}) {
  return (
    <div className="hf-conflict-value">
      <div className="hf-conflict-source">{label}</div>
      <div className="hf-field-value">{formatValue(value)}</div>
      {onChoose ? (
        <button className="fr-btn fr-btn--sm fr-btn--secondary" type="button" onClick={onChoose}>
          Choisir {label}
        </button>
      ) : null}
    </div>
  );
}

function formatValue(value: string | null): string {
  return value ?? "Non renseigné";
}
