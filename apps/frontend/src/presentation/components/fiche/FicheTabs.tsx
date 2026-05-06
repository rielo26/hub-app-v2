import type {
  HistoriqueEntry,
  Produit,
  ProduitHUB,
  ProduitSDPCOverlapFields,
  SourceFields
} from "@hub/shared";

import { DABadgeList, DABoolDisplay, DADictDisplay } from "../da/DADisplayFields";
import { HubField, HubFieldWithBadge, HubSection, SourcePill } from "./FicheUI";
import type { HubEditSectionProps } from "./HubEditForm";
import { HubArchitectureEditSection, HubEquipeEditSection, HubInfoEditSection } from "./HubEditForm";

export function HistorySection({
  entries,
  error,
  isLoading
}: {
  entries: HistoriqueEntry[];
  error: unknown;
  isLoading: boolean;
}) {
  return (
    <HubSection icon="history" title="Historique">
        {isLoading ? (
          <div className="hub-state">
            <div className="fr-spinner" aria-label="Chargement" />
            <p>Chargement de l'historique...</p>
          </div>
        ) : null}

        {error ? (
          <div className="fr-alert fr-alert--warning">
            <h3 className="fr-alert__title">Historique indisponible</h3>
            <p>{error instanceof Error ? error.message : "Erreur inconnue"}</p>
          </div>
        ) : null}

        {!isLoading && !error && entries.length === 0 ? (
          <p>Aucune modification enregistrée.</p>
        ) : null}

        {!isLoading && !error && entries.length > 0 ? (
          <div className="fr-table fr-table--bordered hub-history-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Champ</th>
                  <th scope="col">Ancienne valeur</th>
                  <th scope="col">Nouvelle valeur</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, index) => (
                  <tr key={`${entry.date}-${entry.champ}-${index}`}>
                    <td>{formatHistoryDate(entry.date)}</td>
                    <td>{entry.auteur || "Non renseigné"}</td>
                    <td>{entry.champ || "Non renseigné"}</td>
                    <td>{entry.ancienne_valeur || ""}</td>
                    <td>{entry.nouvelle_valeur || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
    </HubSection>
  );
}

export function InfoTab({
  editProps,
  hubData,
  isEditing = false,
  produit,
  sdpcValues,
  sourceFields
}: {
  editProps?: HubEditSectionProps;
  hubData: ProduitHUB;
  isEditing?: boolean;
  produit: Produit;
  sdpcValues: Partial<ProduitSDPCOverlapFields>;
  sourceFields: SourceFields;
}) {
  if (isEditing && editProps) {
    return <HubInfoEditSection {...editProps} />;
  }

  return (
    <HubSection icon="file" title="Présentation">
      <div className="hub-field-grid">
        <HubField label="Contexte projet" pill={<SourcePill source="metier" locked={false} />}>
          {formatNullableValue(produit.contexte)}
        </HubField>
        <HubField label="Objectifs projet" pill={<SourcePill source="metier" locked={false} />}>
          {formatNullableValue(produit.objectif)}
        </HubField>
        <HubField label="Enjeux projet" pill={<SourcePill source="metier" locked={false} />}>
          <HubFieldWithBadge
            fieldKey="Enjeux_projet"
            hubData={hubData}
            sdpcValues={sdpcValues}
            sourceFields={sourceFields}
          />
        </HubField>
        <HubField label="Acteurs projet" pill={<SourcePill source="metier" locked={false} />}>
          <HubFieldWithBadge
            fieldKey="Acteurs_projet"
            hubData={hubData}
            sdpcValues={sdpcValues}
            sourceFields={sourceFields}
          />
        </HubField>
      </div>
    </HubSection>
  );
}

export function EquipeTab({
  editProps,
  hubData,
  isEditing = false,
  produit,
  sdpcValues,
  sourceFields
}: {
  editProps?: HubEditSectionProps;
  hubData: ProduitHUB;
  isEditing?: boolean;
  produit: Produit;
  sdpcValues: Partial<ProduitSDPCOverlapFields>;
  sourceFields: SourceFields;
}) {
  if (isEditing && editProps) {
    return <HubEquipeEditSection {...editProps} />;
  }

  return (
    <HubSection icon="users" title="Acteurs et responsabilités">
      <div className="hub-field-grid">
        <HubField label="Équipe métier">
          <HubFieldWithBadge
            fieldKey="Equipe_metier"
            hubData={hubData}
            sdpcValues={sdpcValues}
            sourceFields={sourceFields}
          />
        </HubField>
        <HubField label="Product Manager">
          <HubFieldWithBadge
            fieldKey="Product_manager"
            hubData={hubData}
            sdpcValues={sdpcValues}
            sourceFields={sourceFields}
          />
        </HubField>
        <HubField label="Product Owner">{formatNullableValue(produit.productOwner)}</HubField>
        <HubField label="Acteurs métier SI applicatif">
          {formatNullableValue(produit.acteursMetierSI)}
          <p className="fr-hint-text">Champ HUB — non issu d'une source externe</p>
        </HubField>
        <HubField label="Designer">{formatNullableValue(produit.designer)}</HubField>
        <HubField label="Architecte SI">{formatNullableValue(produit.architecteSI)}</HubField>
        <HubField label="Développeur">{formatNullableValue(produit.developpeur)}</HubField>
        <HubField label="Production">{formatNullableValue(produit.production)}</HubField>
      </div>
    </HubSection>
  );
}

export function ArchitectureTab({
  editProps,
  hubData,
  isEditing = false
}: {
  editProps?: HubEditSectionProps;
  hubData: ProduitHUB;
  isEditing?: boolean;
}) {
  if (isEditing && editProps) {
    return <HubArchitectureEditSection {...editProps} />;
  }

  return (
    <>
      <HubSection icon="file" title="Données et échanges">
        <div className="hub-field-grid">
          <HubField label="Type de données"><DABadgeList value={hubData.Type_donnees} /></HubField>
          <HubField label="Mode d'échange"><DABadgeList value={hubData.Mode_echange} /></HubField>
          <HubField label="Sensibilité des données"><DABadgeList value={hubData.Sensibilite_donnees} /></HubField>
          <HubField label="Technologies"><DABadgeList value={hubData.Technos} /></HubField>
          <HubField label="Services utilisés">{formatNullableValue(hubData.Services_utilises)}</HubField>
          <HubField label="Dépendances SI">{formatNullableValue(hubData.Dependances_SI)}</HubField>
          <HubField label="Contient des fichiers"><DABoolDisplay value={hubData.Contient_fichiers} /></HubField>
        </div>
      </HubSection>
      <HubSection icon="file" title="Besoins DICT">
        <div className="hub-field-grid">
          <HubField label="Disponibilité"><DADictDisplay value={hubData.Besoin_DICT_Disponibilite} /></HubField>
          <HubField label="Intégrité"><DADictDisplay value={hubData.Besoin_DICT_Integrite} /></HubField>
          <HubField label="Confidentialité"><DADictDisplay value={hubData.Besoin_DICT_Confidentialite} /></HubField>
          <HubField label="Traçabilité"><DADictDisplay value={hubData.Besoin_DICT_Tracabilite} /></HubField>
        </div>
      </HubSection>
      <HubSection icon="file" title="Disponibilité et continuité">
        <div className="hub-field-grid">
          <HubField label="Période standard">{formatNullableValue(hubData.Periode_standard)}</HubField>
          <HubField label="Période critique">{formatNullableValue(hubData.Periode_critique)}</HubField>
          <HubField label="Période de charge">{formatNullableValue(hubData.Periode_charge)}</HubField>
          <HubField label="PCA"><DABoolDisplay value={hubData.PCA} /></HubField>
          <HubField label="PRA"><DABoolDisplay value={hubData.PRA} /></HubField>
          <HubField label="PDMA">{formatNullableValue(hubData.PDMA)}</HubField>
          <HubField label="DMIA">{formatNullableValue(hubData.DMIA)}</HubField>
          <HubField label="Impact perte de données">{formatNullableValue(hubData.Impact_perte_donnees)}</HubField>
          <HubField label="Impact défaillance service">{formatNullableValue(hubData.Impact_defaillance)}</HubField>
          <HubField label="Traitements automatisés">{formatNullableValue(hubData.Batchs)}</HubField>
        </div>
      </HubSection>
    </>
  );
}

function formatNullableValue(value: string | null): string {
  return value ?? "Non renseigné";
}

function formatHistoryDate(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "";
  }

  return new Date(timestamp * 1000).toLocaleString("fr-FR");
}
