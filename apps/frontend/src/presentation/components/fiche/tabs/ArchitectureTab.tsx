import type { Produit } from "@hub/shared";

import { DABadgeList, DABoolDisplay, DADictDisplay } from "../../da/DADisplayFields";
import { Field } from "../Field";
import { Section } from "../Section";

export function ArchitectureTab({ produit }: { produit: Produit }) {
  return (
    <>
      <Section title="Données et échanges">
        <div className="hf-field-grid">
          <Field label="Type de données"><DABadgeList value={produit.typeDonnees} /></Field>
          <Field label="Mode d'échange"><DABadgeList value={produit.modeEchange} /></Field>
          <Field label="Sensibilité"><DABadgeList value={produit.sensibiliteDonnees} /></Field>
          <Field label="Technologies"><DABadgeList value={produit.technos} /></Field>
          <Field label="Services utilisés">{formatValue(produit.servicesUtilises)}</Field>
          <Field label="Dépendances SI">{formatValue(produit.dependancesSI)}</Field>
          <Field label="Contient des fichiers"><DABoolDisplay value={produit.contientFichiers} /></Field>
        </div>
      </Section>
      <Section title="Besoins DICT">
        <div className="hf-field-grid">
          <Field label="Disponibilité"><DADictDisplay value={produit.besoinDictDisponibilite} /></Field>
          <Field label="Intégrité"><DADictDisplay value={produit.besoinDictIntegrite} /></Field>
          <Field label="Confidentialité"><DADictDisplay value={produit.besoinDictConfidentialite} /></Field>
          <Field label="Traçabilité"><DADictDisplay value={produit.besoinDictTracabilite} /></Field>
        </div>
      </Section>
    </>
  );
}

function formatValue(value: string | null): string {
  return value ?? "Non renseigné";
}
