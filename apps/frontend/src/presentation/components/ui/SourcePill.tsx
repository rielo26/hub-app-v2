export function SourcePill({ source }: { source: string | null }) {
  if (!source) {
    return null;
  }

  return <span className="hb-source-pill">{source}</span>;
}
