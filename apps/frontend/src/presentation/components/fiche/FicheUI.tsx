import type {
  FieldConflictState,
  ProduitHUB,
  ProduitHUBEditFields,
  ProduitSDPCOverlapFields,
  SourceKey,
  SourceFields
} from "@hub/shared";
import type { JSX, ReactNode } from "react";
import { useId } from "react";

import { getFieldConflictState } from "../../../domain/usecases";

export const HUB_ICONS: Record<string, JSX.Element> = {
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
    </>
  ),
  close: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />
};

export function HubIcon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {HUB_ICONS[name]}
    </svg>
  );
}

export function HubStatusPill({ statut }: { statut: string | null }) {
  const map: Record<string, { label: string; dot: string; bg: string; fg: string }> = {
    "En RUN": { label: "En RUN", dot: "#18753C", bg: "#B8FEC9", fg: "#18753C" },
    "En construction": { label: "En construction", dot: "#0063CB", bg: "#E8EDFF", fg: "#0063CB" },
    "En fin de vie": { label: "En fin de vie", dot: "#B34000", bg: "#FFE9E5", fg: "#B34000" },
    "Décommissionné": { label: "Décommissionné", dot: "#666", bg: "#EEE", fg: "#3A3A3A" }
  };
  const s = (statut && map[statut]) || {
    label: statut ?? "Non renseigné",
    dot: "#929292",
    bg: "#EEEEEE",
    fg: "#3A3A3A"
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 8px 3px 7px",
        borderRadius: 999,
        background: s.bg,
        color: s.fg,
        fontSize: 11.5,
        fontWeight: 550
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 999, background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

export function HubSourceStatusWarning({
  hubStatut,
  produitStatut
}: {
  hubStatut: string | null;
  produitStatut: string | null;
}) {
  if (hubStatut !== null || produitStatut === null) {
    return null;
  }

  return (
    <span className="fr-badge fr-badge--warning">
      Statut proposé par la source — non validé HUB
    </span>
  );
}

export function HubSection({
  children,
  icon,
  title
}: {
  children: ReactNode;
  icon: string;
  title: string;
}) {
  return (
    <section className="hub-modal-section">
      <header className="hub-modal-section-header">
        <HubIcon name={icon} size={15} />
        <h3>{title}</h3>
      </header>
      <div className="hub-modal-section-body">{children}</div>
    </section>
  );
}

export function HubField({ children, label, pill }: { children: ReactNode; label: string; pill?: ReactNode }) {
  return (
    <div className="hub-field">
      <div className="hub-field-label">
        <span>{label}</span>
        {pill}
      </div>
      <div className="hub-field-value">{children}</div>
    </div>
  );
}

export function FieldConflictBadge({ state }: { state: FieldConflictState }) {
  if (state.kind === "conflict") {
    return <span className="fr-badge fr-badge--warning hub-field-badge">SDPC mis à jour</span>;
  }

  if (state.kind === "source-managed") {
    return <span className="fr-badge fr-badge--blue-cumulus hub-field-badge">{state.sourceName}</span>;
  }

  return null;
}

export function HubFieldWithBadge({
  fieldKey,
  hubData,
  sdpcValues,
  sourceFields
}: {
  fieldKey: keyof ProduitHUBEditFields;
  hubData: ProduitHUB;
  sdpcValues: Partial<ProduitSDPCOverlapFields>;
  sourceFields: SourceFields;
}) {
  const state = getFieldConflictState(fieldKey, hubData[fieldKey], sdpcValues, sourceFields);

  return (
    <>
      <span className="hub-field-value-text">{formatNullableValue(hubData[fieldKey])}</span>
      <FieldConflictBadge state={fieldKey !== "statut" ? state : { kind: "ok" }} />
    </>
  );
}

function formatNullableValue(value: string | null): string {
  return value ?? "Non renseigné";
}

export function SourcePill({ locked, source }: { source: SourceKey; locked: boolean }) {
  const tooltipId = useId();
  const sourceInfo = getSourceInfo(source);

  return (
    <span className="hub-source">
      <span
        aria-describedby={tooltipId}
        className={`fr-badge fr-badge--sm${sourceInfo.badgeClass ? ` ${sourceInfo.badgeClass}` : ""}`}
        tabIndex={0}
      >
        {sourceInfo.shortLabel}
      </span>
      {locked ? (
        <span aria-hidden={false} aria-label="Lecture seule" className="fr-icon-lock-line" />
      ) : null}
      <span className="fr-tooltip" id={tooltipId} role="tooltip">
        Source : {sourceInfo.fullLabel}
      </span>
    </span>
  );
}

const SOURCE_INFO: Record<SourceKey, { badgeClass: string; shortLabel: string; fullLabel: string }> = {
  cmdb: { badgeClass: "fr-badge--info", shortLabel: "CMDB", fullLabel: "CMDB" },
  cloud: { badgeClass: "fr-badge--success", shortLabel: "Cloud", fullLabel: "Cloud" },
  vcenter: { badgeClass: "", shortLabel: "vCenter", fullLabel: "vCenter" },
  metier: { badgeClass: "fr-badge--new", shortLabel: "Métier", fullLabel: "Référentiel métier" },
  manuel: { badgeClass: "fr-badge--warning", shortLabel: "Manuel", fullLabel: "Saisie manuelle" }
};

function getSourceInfo(source: SourceKey): { badgeClass: string; shortLabel: string; fullLabel: string } {
  return SOURCE_INFO[source] ?? SOURCE_INFO.manuel;
}
