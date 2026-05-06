import type { HistoriqueEntry } from "@hub/shared";

export function HistoryTab({ entries }: { entries: HistoriqueEntry[] }) {
  if (entries.length === 0) {
    return <p className="hf-empty">Aucune modification enregistrée.</p>;
  }

  return (
    <div className="hf-history">
      {entries.map((entry, index) => (
        <article key={`${entry.date}-${entry.champ}-${index}`}>
          <time>{formatDate(entry.date)}</time>
          <strong>{entry.champ || "Champ"}</strong>
          <span>{entry.auteur || "Auteur inconnu"}</span>
          <p>
            {entry.ancienne_valeur || "—"} → {entry.nouvelle_valeur || "—"}
          </p>
        </article>
      ))}
    </div>
  );
}

function formatDate(timestamp: number): string {
  return Number.isFinite(timestamp) && timestamp > 0
    ? new Date(timestamp * 1000).toLocaleDateString("fr-FR")
    : "—";
}
