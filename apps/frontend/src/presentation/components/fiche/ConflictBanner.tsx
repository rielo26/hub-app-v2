export function ConflictBanner({
  count,
  onResolveAll
}: {
  count: number;
  onResolveAll?: (winner: "hub" | "sdpc") => void;
}) {
  if (count <= 0) {
    return null;
  }

  return (
    <div className="hf-conflict" role="status">
      <div>
        <strong>{count} conflit{count > 1 ? "s" : ""} de données</strong>
        <span>Comparez les valeurs HUB et SDPC puis choisissez la valeur à conserver.</span>
      </div>
      {onResolveAll ? (
        <div className="hf-conflict-actions">
          <button className="fr-btn fr-btn--sm fr-btn--secondary" type="button" onClick={() => onResolveAll("hub")}>
            Tout garder HUB
          </button>
          <button className="fr-btn fr-btn--sm fr-btn--secondary" type="button" onClick={() => onResolveAll("sdpc")}>
            Tout prendre SDPC
          </button>
        </div>
      ) : null}
    </div>
  );
}
