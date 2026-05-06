import type {
  HistoriqueEntry,
  Produit,
  ProduitHUB,
  ProduitHUBEditFields,
  ProduitSDPC,
  ProduitSDPCOverlapFields,
  SourceFields,
  StatutMapping
} from "@hub/shared";
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";

import { parseSourceFields } from "../../domain/usecases";
import { paths } from "../../router/paths";
import type { HubDAForm } from "../components/da/DAFormFields";
import { HubIcon, HubSourceStatusWarning, HubStatusPill } from "../components/fiche/FicheUI";
import {
  toDAPatchFields,
  toHubDAForm,
  toHubForm,
  toPatchFields
} from "../components/fiche/HubEditForm";
import type {
  HubEditForm as HubEditFormState,
  HubEditSectionProps,
  ResolveConflictHandler
} from "../components/fiche/HubEditForm";
import { ArchitectureTab, EquipeTab, HistorySection, InfoTab } from "../components/fiche/FicheTabs";
import { useFicheProduitViewModel } from "../viewmodels";

type FicheTab = "info" | "equipe" | "architecture" | "history";
type ProduitOutletContext = {
  closeModal?: () => void;
};

export function FicheProduitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const outletContext = useOutletContext<ProduitOutletContext | undefined>();
  const closeModal = outletContext?.closeModal;
  const {
    produit,
    hubData,
    historique,
    sdpcData,
    statutMapping,
    isLoading,
    isFetchingHub,
    isLoadingHub,
    isLoadingHistorique,
    isLoadingSdpc,
    isPatchingHub,
    isResolvingConflict,
    error,
    hubError,
    historiqueError,
    sdpcError,
    patchHubError,
    resolveConflictError,
    patchHub,
    resolveConflict
  } = useFicheProduitViewModel(id);
  const [isEditing, setIsEditing] = useState(false);
  const [tab, setTab] = useState<FicheTab>("info");
  const [form, setForm] = useState<HubEditFormState>(() => toHubForm(null));
  const [daForm, setDaForm] = useState<HubDAForm>(() => toHubDAForm(null));

  useEffect(() => {
    if (!isEditing) {
      setForm(toHubForm(hubData));
      setDaForm(toHubDAForm(hubData));
    }
  }, [hubData, isEditing]);

  async function handleSubmit() {
    await patchHub({
      ...toPatchFields(form, hubData, sdpcData),
      ...toDAPatchFields(daForm)
    });
    setIsEditing(false);
  }

  function handleCancel() {
    setForm(toHubForm(hubData));
    setDaForm(toHubDAForm(hubData));
    setIsEditing(false);
  }

  function handleClose() {
    if (closeModal) {
      closeModal();
      return;
    }

    navigate(paths.produits);
  }

  return (
    <section className="hub-product-panel">
        {isLoading ? (
          <div className="hub-state">
            <div className="fr-spinner" aria-label="Chargement" />
            <p>Chargement du produit...</p>
          </div>
        ) : null}

        {error ? (
          <div className="fr-alert fr-alert--error">
            <h1 className="fr-alert__title">Erreur de chargement</h1>
            <p>{error instanceof Error ? error.message : "Erreur inconnue"}</p>
          </div>
        ) : null}

        {!isLoading && !error && !produit ? (
          <div className="fr-alert fr-alert--warning">
            <h1 className="fr-alert__title">Produit introuvable</h1>
            <p>Aucun produit ne correspond a l'identifiant demande.</p>
          </div>
        ) : null}

        {produit ? (
          <div className="hub-modal-shell">
            <div className="hub-modal-head">
              <div className="hub-modal-head-left">
                <div className="hub-modal-eyebrow">
                  <span>{produit.source ?? "HUB"}</span>
                  <HubIcon name="chevron" size={12} />
                  <span>Fiche produit</span>
                </div>
                <div className="hub-modal-title-row">
                  <h2 className="hub-modal-title">{produit.nom}</h2>
                  <HubStatusPill statut={produit.statut} />
                  {hubData ? <HubSourceStatusWarning hubStatut={hubData.statut} produitStatut={produit.statut} /> : null}
                </div>
                {produit.contexte ? <p className="hub-modal-desc">{produit.contexte}</p> : null}
              </div>
              <button className="hub-modal-close" onClick={handleClose} aria-label="Fermer" type="button">
                <HubIcon name="close" size={18} />
              </button>
            </div>

            <div className="hub-modal-tabs">
              {[
                { id: "info", label: "Informations", icon: "file" },
                { id: "equipe", label: "Équipe", icon: "users" },
                { id: "architecture", label: "Architecture", icon: "file" },
                { id: "history", label: "Historique", icon: "history" }
              ].map((item) => (
                <button
                  key={item.id}
                  className={`hub-modal-tab${tab === item.id ? " is-active" : ""}`}
                  onClick={() => setTab(item.id as FicheTab)}
                  type="button"
                >
                  <HubIcon name={item.icon} size={13} />
                  {item.label}
                </button>
              ))}
            </div>

            <div className="hub-modal-body">
              <HubDataPanel
                activeTab={tab}
                daForm={daForm}
                entries={historique}
                form={form}
                historiqueError={historiqueError}
                hubData={hubData}
                hubError={hubError}
                hubId={produit.hubId}
                isEditing={isEditing}
                isFetchingHub={isFetchingHub}
                isLoadingHistorique={isLoadingHistorique}
                isLoadingHub={isLoadingHub}
                isLoadingSdpc={isLoadingSdpc}
                isPatchingHub={isPatchingHub}
                isResolvingConflict={isResolvingConflict}
                patchHubError={patchHubError}
                produit={produit}
                resolveConflictError={resolveConflictError}
                sdpcData={sdpcData}
                sdpcError={sdpcError}
                sdpcStatut={produit.statut}
                statutMapping={statutMapping}
                onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))}
                onChangeDa={(updates) => setDaForm((current) => ({ ...current, ...updates }))}
                onResolveConflict={resolveConflict}
              />
            </div>

            <div className="hub-modal-foot">
              <div style={{ flex: 1 }} />
              {isEditing ? (
                <>
                  <button
                    className="hub-btn hub-btn-ghost"
                    disabled={isFetchingHub || isResolvingConflict}
                    onClick={handleCancel}
                    type="button"
                  >
                    Annuler
                  </button>
                  <button
                    className="hub-btn hub-btn-primary"
                    disabled={isPatchingHub || isResolvingConflict || isFetchingHub}
                    type="button"
                    onClick={() => void handleSubmit()}
                  >
                    {isPatchingHub ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </>
              ) : (
                <button
                  className="hub-btn hub-btn-primary"
                  disabled={!hubData}
                  onClick={() => setIsEditing(true)}
                  type="button"
                >
                  <HubIcon name="edit" size={14} />
                  Modifier
                </button>
              )}
            </div>
          </div>
        ) : null}
    </section>
  );
}

function HubDataPanel({
  activeTab,
  daForm,
  entries,
  form,
  historiqueError,
  hubData,
  hubError,
  hubId,
  isEditing,
  isFetchingHub,
  isLoadingHistorique,
  isLoadingHub,
  isLoadingSdpc,
  isPatchingHub,
  isResolvingConflict,
  patchHubError,
  produit,
  resolveConflictError,
  sdpcData,
  sdpcError,
  sdpcStatut,
  statutMapping,
  onChange,
  onChangeDa,
  onResolveConflict
}: {
  activeTab: FicheTab;
  daForm: HubDAForm;
  entries: HistoriqueEntry[];
  form: HubEditFormState;
  historiqueError: unknown;
  hubData: ProduitHUB | null;
  hubError: unknown;
  hubId: number;
  isEditing: boolean;
  isFetchingHub: boolean;
  isLoadingHistorique: boolean;
  isLoadingHub: boolean;
  isLoadingSdpc: boolean;
  isPatchingHub: boolean;
  isResolvingConflict: boolean;
  patchHubError: unknown;
  produit: Produit;
  resolveConflictError: unknown;
  sdpcData: ProduitSDPC | null;
  sdpcError: unknown;
  sdpcStatut: string | null;
  statutMapping: StatutMapping[];
  onChange: (key: keyof ProduitHUBEditFields, value: string) => void;
  onChangeDa: (updates: Partial<HubDAForm>) => void;
  onResolveConflict: ResolveConflictHandler;
}) {
  const sourceFields = parseSourceFields(hubData?.source_fields ?? null);
  const sdpcValues = sdpcData ?? {};
  const editProps: HubEditSectionProps | undefined = hubData
    ? {
        daForm,
        form,
        hubData,
        isFetchingHub,
        isPatchingHub,
        isResolvingConflict,
        sdpcStatut,
        sdpcValues,
        sourceFields,
        statutMapping,
        onChange,
        onChangeDa,
        onResolveConflict
      }
    : undefined;

  return (
    <>
      {isLoadingHub ? (
        <div className="hub-state">
          <div className="fr-spinner" aria-label="Chargement" />
          <p>Chargement des données HUB...</p>
        </div>
      ) : null}

      {hubError ? (
        <div className="fr-alert fr-alert--error">
          <h3 className="fr-alert__title">Erreur de chargement HUB</h3>
          <p>{hubError instanceof Error ? hubError.message : "Erreur inconnue"}</p>
        </div>
      ) : null}

      {hubData?.ref_sdpc && isLoadingSdpc ? (
        <div className="hub-state">
          <div className="fr-spinner" aria-label="Chargement" />
          <p>Chargement des données SDPC...</p>
        </div>
      ) : null}

      {sdpcError ? (
        <div className="fr-alert fr-alert--warning">
          <h3 className="fr-alert__title">Données SDPC non disponibles</h3>
          <p>{sdpcError instanceof Error ? sdpcError.message : "Erreur inconnue"}</p>
        </div>
      ) : null}

      {!isLoadingHub && !hubError && !hubData ? (
        <div className="fr-alert fr-alert--info">
          <h3 className="fr-alert__title">
            {hubId > 0 ? "Données HUB introuvables" : "Produit non lié au catalogue HUB"}
          </h3>
          <p>
            {hubId > 0
              ? "Aucun enregistrement HUB ne correspond à cet identifiant."
              : "Ce produit n'est pas encore enrichi dans le catalogue HUB. Les données HUB ne sont pas disponibles."}
          </p>
        </div>
      ) : null}

      {resolveConflictError ? (
        <div className="fr-alert fr-alert--error">
          <h3 className="fr-alert__title">Erreur de résolution du conflit</h3>
          <p>{resolveConflictError instanceof Error ? resolveConflictError.message : "Erreur inconnue"}</p>
        </div>
      ) : null}

      {patchHubError ? (
        <div className="fr-alert fr-alert--error">
          <h3 className="fr-alert__title">Erreur d'enregistrement</h3>
          <p>{patchHubError instanceof Error ? patchHubError.message : "Erreur inconnue"}</p>
        </div>
      ) : null}

      {hubData && activeTab === "info" ? (
        <InfoTab
          editProps={editProps}
          hubData={hubData}
          isEditing={isEditing}
          produit={produit}
          sdpcValues={sdpcValues}
          sourceFields={sourceFields}
        />
      ) : null}
      {hubData && activeTab === "equipe" ? (
        <EquipeTab
          editProps={editProps}
          hubData={hubData}
          isEditing={isEditing}
          produit={produit}
          sdpcValues={sdpcValues}
          sourceFields={sourceFields}
        />
      ) : null}
      {hubData && activeTab === "architecture" ? (
        <ArchitectureTab editProps={editProps} hubData={hubData} isEditing={isEditing} />
      ) : null}
      {activeTab === "history" ? (
        <HistorySection entries={entries} error={historiqueError} isLoading={isLoadingHistorique} />
      ) : null}
    </>
  );
}

function formatNullableValue(value: string | null): string {
  return value ?? "Non renseigné";
}
