export const DICT_LEVELS: Record<number, { bg: string; fg: string; label: string }> = {
  1: { bg: "#B8FEC9", fg: "#18753C", label: "1 — Faible" },
  2: { bg: "#FEF7B2", fg: "#716043", label: "2 — Moyen" },
  3: { bg: "#FFE4B2", fg: "#B34000", label: "3 — Élevé" },
  4: { bg: "#FFE9E5", fg: "#CE0500", label: "4 — Critique" }
};

export function DABadgeList({ value }: { value: string[] | null }) {
  if (!value || value.length === 0) {
    return <span className="hub-field-empty">Non renseigné</span>;
  }
  return (
    <span className="hub-badge-list">
      {value.map((item) => (
        <span key={item} className="fr-badge fr-badge--blue-cumulus hub-da-badge">
          {item}
        </span>
      ))}
    </span>
  );
}

export function DABoolDisplay({ value }: { value: boolean | null }) {
  if (value === null) {
    return <span className="hub-field-empty">Non renseigné</span>;
  }
  return (
    <span className={`fr-badge ${value ? "fr-badge--success" : "fr-badge--error"}`}>
      {value ? "Oui" : "Non"}
    </span>
  );
}

export function DADictDisplay({ value }: { value: number | null }) {
  if (!value || !DICT_LEVELS[value]) {
    return <span className="hub-field-empty">Non renseigné</span>;
  }
  const { bg, fg, label } = DICT_LEVELS[value];
  return (
    <span
      style={{
        background: bg,
        borderRadius: 4,
        color: fg,
        display: "inline-block",
        fontSize: 12,
        fontWeight: 600,
        padding: "2px 8px"
      }}
    >
      {label}
    </span>
  );
}
