import type { ReactNode } from "react";

export function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="hf-section">
      <h3>{title}</h3>
      <div className="hf-section-body">{children}</div>
    </section>
  );
}
