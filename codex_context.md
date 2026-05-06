# HUB App v2 — Codex Context

## Projet
Application web de cartographie du Système d'Information (SI).
Restitution et édition des données issues de tables Grist ("vues produit").
Stack K8S-ready, architecture Clean, monorepo pnpm.

---

## Architecture

```
hub-app-v2/
  apps/
    frontend/   — React 18 + TypeScript + Vite + DSFR + React Query + React Router
    backend/    — Fastify + TypeScript + undici (Grist client)
  packages/
    shared/     — types TypeScript partagés (domaine)
  docker/
    frontend.Dockerfile  (build Vite → nginx:alpine)
    backend.Dockerfile   (build TS → node:alpine)
  docker-compose.yml     (dev local)
  k8s/                   — manifests Deployment/Service/Ingress/Secret
```

### Frontend — Clean Architecture
```
src/
  domain/
    models/       — types métier (@hub/shared)
    repositories/ — interfaces (IProduitRepository...)
    usecases/     — logique métier pure
  data/
    api/          — GristApiClient (appels vers /api/*)
    repositories/ — implémentations Grist
    mappers/      — GristRow → domain model
    di.ts         — injection de dépendances
  presentation/
    pages/        — ProduitsPage, FicheProduitPage...
    components/
      layout/     — AppShell
      shared/     — composants réutilisables
    viewmodels/   — hooks React Query
  store/          — Zustand
  router/         — routes + paths.ts
```

### Backend — Fastify
```
src/
  routes/         — /api/produits, /api/me/permissions
  services/
    grist.service.ts    — appels Grist API
    cache.service.ts    — no-op (Redis non utilisé)
  middleware/
    auth.ts             — mock user dev / ProConnect prod
  config/env.ts         — zod schema env vars
```

---

## Connexion Grist

- **URL** : `http://localhost:47478` (dev) / `http://hub-grist-service:8484` (K8S)
- **Doc ID** : `eY8d1GGmNPupVoukUWsScQ` (Carto-SI-juste-modele)
- **API Key** : variable d'env `GRIST_API_KEY`
- **Format réponse** : `GET /api/docs/{docId}/tables/{tableId}/records` → `{ records: [{ id, fields }] }`
- **Auth** : header `Authorization: Bearer {GRIST_API_KEY}`

---

## Schéma Grist (extrait .grist 28/04/2026)

### `VUE_FICHE_Produit` ← TABLE SOURCE PRINCIPALE POUR LE FRONT
```
id, Cle_Source, Produit (int = id HUB_Catalogue_Produits),
Nom_Affiche, Statut, Description, Chef_de_produit, Parent_SDPSN,
Apps_Liees, Equipements_Lies,
Nb_Instances, Nb_Equipements, Nb_Liens_Entrants, Nb_Liens_Sortants,
Cycle_Detecte (bool), source, sdpsn_id, hub_tech_id
```

### `HUB_Catalogue_Produits` — champs éditables HUB
```
id, source, ref_sdpc, ref_hub_tech, statut,
Nom_projet, Contexte_projet, Enjeux_projet, Acteurs_projet,
source_fields (JSON TEXT), source_fields2,
Equipe_metier, Product_manager, Acteurs_metier_SI_applicatif,
Product_owner, Designer, Architecte_SI, Developpeur, Production
```

### `SDPC_Produits` — source read-only
```
id, Nom_projet, Contexte_projet, Objectif_projet, Enjeux_projet,
Planning_projet, Acteurs_projet, statut, Equipe_metier, Product_manager
```

---

## Types domaine (`packages/shared/src/index.ts`)

```typescript
// Modèle domaine unifié — mappé depuis VUE_FICHE_Produit
type Produit = {
  id: number;
  nom: string;             // Nom_Affiche → 'Sans nom'
  statut: string | null;
  description: string | null;
  chefDeProduit: string | null;
  source: string | null;
  appsLiees: string | null;
  equipementsLies: string | null;
  nbInstances: number;
  nbEquipements: number;
  nbLiensEntrants: number;
  nbLiensSortants: number;
  cycleDetecte: boolean;
  cleSource: string | null;
  hubId: number;           // = champ Produit de VUE_FICHE_Produit
}
```

---

## Auth

- **Dev** : mock user `{ id: "dev", email: "dev@local", role: "editor" }`
- **Prod** : ProConnect OIDC — JWT validé backend, `request.user` injecté

---

## Variables d'environnement

### Backend
```
NODE_ENV=development
PORT=3001
GRIST_BASE_URL=http://localhost:47478
GRIST_DOC_ID=eY8d1GGmNPupVoukUWsScQ
GRIST_API_KEY=<secret>
PROCONNECT_ISSUER=<url>          # prod only
PROCONNECT_CLIENT_ID=<id>        # prod only
PROCONNECT_CLIENT_SECRET=<secret># prod only
```

### Frontend
```
VITE_API_BASE_URL=http://localhost:3001   # dev (proxy Vite)
```

---

## État du projet

### ✅ Fait
- Monorepo pnpm bootstrappé (Ordre #1)
- GristService réel + pipeline produits, mapper, pages (Ordres #2-3)
- Édition champs HUB, gestion conflits source_fields, audit trail HISTORIQUE (Ordres #4-6)
- Auth ProConnect OIDC + K8S manifests + filtres ProduitsPage (Ordres #7-9)
- Robustesse backend + diagnostic SDPC (Ordres #10-11)
- 21 champs DA intégrés : types, mapper, backend, onglet Architecture lecture + section formulaire édition (Ordre #16)
- Rendu visuel DA onglet Architecture : ChoiceList en badges, Bool en badges Oui/Non, DICT en échelle colorée 1-4 (Ordre #17)
- UI primitives fiche extraites (HubIcon, HubStatusPill, HubSection, HubField, FieldConflictBadge, HubFieldWithBadge) (Ordre #21)
- Onglets lecture extraits (InfoTab, EquipeTab, ArchitectureTab, HistorySection) (Ordre #22)
- Refactoring complet FicheProduitPage.tsx : 1200L → 358L, 5 fichiers composants créés (Ordres #20-23)
- Bug "Prendre la main" corrigé (reset form conditionné à !isEditing, verrou isFetchingHub) + édition disponible sur chaque onglet (Ordre #24)
- Corrections UX fiche : Contexte_projet ajouté en édition, label "Acteurs métier SI applicatif" complet, indicateur statut SDPC non validé (Ordre #25)
- Indicateur "Issu de SDPC" sur les tuiles (Ordre #28)
- SourcePill composant + FIELD_SOURCES (Ordre #29)
- Cache backend Grist TTL 30s (Ordre #30) + SourcePill sur tuiles (Ordre #31)
- Typecheck 0 erreur ✅

---

## Historique des ordres

| # | Date | Ordre | Statut |
|---|------|-------|--------|
| 1 | 2026-04-27 | Bootstrap monorepo | ✅ DONE |
| 2 | 2026-04-27 | GristService réel + pipeline produits | ✅ DONE |
| 3 | 2026-04-27 | Correction mapper + pages vers VUE_FICHE_Produit | ✅ DONE |
| 4 | 2026-04-27 | Édition champs HUB + fiche deux sections | ✅ DONE |
| 5 | 2026-04-27 | Gestion conflits source_fields | ✅ DONE |
| 6 | 2026-04-27 | Audit trail HISTORIQUE | ✅ DONE |
| 7 | 2026-04-29 | Auth ProConnect OIDC | ✅ DONE |
| 8 | 2026-04-29 | K8S manifests mise à jour | ✅ DONE |
| 9 | 2026-04-29 | Filtres ProduitsPage | ✅ DONE |
| 10 | 2026-04-29 | Robustesse backend + mapper données incomplètes | ✅ DONE |
| 11 | 2026-04-29 | Diagnostic SDPC — route d'investigation données Grist | ✅ DONE |
| 12–15 | 2026-04-30 | Travaux intermédiaires (voir code) | ✅ DONE |
| 16 | 2026-05-04 | 21 champs DA — types, mapper, backend, onglet Architecture + formulaire | ✅ DONE |
| 17 | 2026-05-05 | Rendu visuel DA onglet Architecture | ✅ DONE |
| 21 | 2026-05-05 | Extraction UI primitives fiche dans components/fiche/FicheUI.tsx | ✅ DONE |
| 22 | 2026-05-05 | Extraction onglets lecture dans components/fiche/FicheTabs.tsx | ✅ DONE |
| 23 | 2026-05-05 | Extraction HubEditForm dans components/fiche/HubEditForm.tsx | ✅ DONE |
| 24 | 2026-05-05 | Bug "Prendre la main" + édition par onglet | ✅ DONE |
| 25 | 2026-05-05 | UX fiche : Contexte_projet éditable, label acteurs complet, badge statut SDPC non validé | ✅ DONE |
| 27 | 2026-05-05 | Ajout statutValide dans Produit + indicateur tuiles (rendu à retravailler) | ✅ DONE |
| 28 | 2026-05-06 | Indicateur "Issu de SDPC" sur les tuiles produits | ✅ DONE |
| 29 | 2026-05-06 | SourcePill — pastille source de données (onglet Informations) | ✅ DONE |
| 30 | 2026-05-06 | Cache in-memory GristService TTL 30s | ✅ DONE |
| 31 | 2026-05-06 | SourcePill sur les tuiles produits | ✅ DONE |

---

## Ordre en cours

---

### Ordre #11 (archivé) — Diagnostic SDPC : route d'investigation données Grist

#### Contexte

Les 429 enregistrements de `VUE_FICHE_Produit` ont `Produit = 0` (hubId nul) et `source = ""`.
Conséquence en cascade : la requête HUB n'est jamais déclenchée, donc `ref_sdpc` est inconnu,
donc les données SDPC ne chargent jamais dans la fiche produit.

Il faut une route de diagnostic pour confirmer où la chaîne est cassée et donner à Oriel
les chiffres exacts pour investiguer dans Grist.

---

#### Tâche unique — `apps/backend/src/routes/diagnostic.ts` (nouveau fichier)

Créer ce fichier et y implémenter une route `GET /api/debug/diagnostic`.

La route doit :
1. N'être active qu'en `NODE_ENV !== "production"` — répondre 404 sinon
2. Interroger les 4 tables Grist : `VUE_FICHE_Produit`, `HUB_Catalogue_Produits`, `SDPC_Produits`, `HISTORIQUE`
3. Pour chaque table, retourner le nombre total de lignes et les 3 premiers enregistrements bruts (id + fields complets)
4. Retourner en plus les compteurs de liaison :
   - dans `VUE_FICHE_Produit` : combien ont le champ `Produit` > 0 (= hubId lié)
   - dans `VUE_FICHE_Produit` : combien ont le champ `sdpsn_id` renseigné et > 0
   - dans `HUB_Catalogue_Produits` : combien ont `ref_sdpc` non null et > 0

Exemple de réponse attendue :
```json
{
  "VUE_FICHE_Produit": {
    "total": 429,
    "avecHubId": 0,
    "avecSdpsnId": 0,
    "sample": [...]
  },
  "HUB_Catalogue_Produits": {
    "total": 12,
    "avecRefSdpc": 3,
    "sample": [...]
  },
  "SDPC_Produits": {
    "total": 85,
    "sample": [...]
  },
  "HISTORIQUE": {
    "total": 7,
    "sample": [...]
  }
}
```

#### Enregistrement de la route dans `apps/backend/src/app.ts`

Importer et enregistrer `diagnosticRoutes` dans `buildApp()`, comme les autres routes.

---

#### Critères de validation

```powershell
$env:PATH = "C:\Users\oriel.samama\Downloads\hub-app-v2\hub-app-v2\.node;$env:PATH"
.\.node\pnpm.CMD typecheck
.\.node\pnpm.CMD --filter backend build
```

- `typecheck` passe sans erreur
- `backend build` passe
- `GET /api/debug/diagnostic` répond 200 avec la structure JSON ci-dessus quand le backend tourne
- `GET /api/debug/diagnostic` répond 404 quand `NODE_ENV=production`

#### Ce que Codex ne doit PAS faire

- Ne pas modifier les routes existantes
- Ne pas modifier le frontend
- Ne pas modifier les types dans `packages/shared`
- Ne pas ajouter de dépendances npm

---

### Ordre #10 — Robustesse backend + mapper pour données incomplètes (archivé)

#### Contexte

`VUE_FICHE_Produit` renvoie 429 enregistrements mais les champs métier sont vides
(`Nom_Affiche: ""`, `Statut: ""`, `Produit: 0`). Seul `Cle_Source` est renseigné.
La formule Grist est à investiguer séparément par Oriel. Cet ordre durcit le code
applicatif pour que l'app reste utilisable en attendant et que les erreurs soient
visibles au lieu d'être silencieuses.

---

#### Fichier 1 — `apps/backend/src/services/grist.service.ts`

Ajouter une méthode `checkConnection()` à la fin de la classe `GristService`,
**après** la méthode `addRecords` :

```typescript
async checkConnection(): Promise<void> {
  const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
  const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables`;

  const response = await request(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${env.GRIST_API_KEY}`,
      Accept: "application/json"
    }
  });

  const bodyText = await response.body.text();

  if (response.statusCode < 200 || response.statusCode >= 300) {
    throw new Error(`Grist connection check failed: HTTP ${response.statusCode} ${bodyText}`);
  }
}
```

Ajouter l'import manquant en haut du fichier (si pas déjà présent) :
```typescript
import { env } from "../config/env.js";
```

---

#### Fichier 2 — `apps/backend/src/routes/health.ts`

Remplacer le contenu complet du fichier :

```typescript
import type { FastifyInstance } from "fastify";

import { GristService } from "../services/grist.service.js";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok" as const }));

  app.get("/api/health/grist", async (_request, reply) => {
    const gristService = new GristService();
    try {
      await gristService.checkConnection();
      return { status: "ok" as const };
    } catch (error) {
      app.log.warn({ error }, "Grist health check failed");
      return reply.code(503).send({
        status: "error" as const,
        message: error instanceof Error ? error.message : String(error)
      });
    }
  });
}
```

---

#### Fichier 3 — `apps/backend/src/routes/produits.ts`

**Ajout d'import** en tête de fichier, après les imports existants :
```typescript
import { env } from "../config/env.js";
```

**Modification du handler `GET /api/produits`** — remplacer le bloc entier :

Avant :
```typescript
app.get("/api/produits", async (): Promise<ProduitRow[]> => {
  try {
    return await gristService.getRecords<ProduitFields>(PRODUCT_TABLE_ID);
  } catch (error) {
    app.log.warn({ error }, "Unable to fetch products from Grist");
    return [];
  }
});
```

Après :
```typescript
app.get("/api/produits", async (_request, reply) => {
  try {
    return await gristService.getRecords<ProduitFields>(PRODUCT_TABLE_ID);
  } catch (error) {
    app.log.error({ error }, "Unable to fetch products from Grist");
    const message =
      env.NODE_ENV !== "production"
        ? `Grist inaccessible : ${error instanceof Error ? error.message : String(error)}`
        : "Erreur d'accès aux données";
    return reply.code(502).send({ error: message });
  }
});
```

---

#### Fichier 4 — `apps/backend/src/server.ts`

Remplacer le contenu complet du fichier :

```typescript
import { buildApp } from "./app.js";
import { env } from "./config/env.js";

const app = await buildApp();

app.log.info(
  {
    GRIST_BASE_URL: env.GRIST_BASE_URL,
    GRIST_DOC_ID: env.GRIST_DOC_ID,
    GRIST_API_KEY_SET: env.GRIST_API_KEY !== "dev-api-key"
  },
  "Configuration Grist"
);

try {
  await app.listen({ host: "0.0.0.0", port: env.PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
```

---

#### Fichier 5 — `apps/frontend/src/data/mappers/produit.mapper.ts`

Modifier **uniquement** la ligne du champ `nom` dans `gristRowToProduit` :

Avant :
```typescript
nom: toNullableString(fields.Nom_Affiche) ?? "Sans nom",
```

Après :
```typescript
nom: toNullableString(fields.Nom_Affiche)
  ?? toNullableString(fields.Cle_Source)
  ?? `Produit #${row.id}`,
```

Aucune autre modification dans ce fichier.

---

#### Fichier 6 — `apps/frontend/src/presentation/pages/FicheProduitPage.tsx`

**Modification 1** — passer `hubId` à `HubSection`.

Dans `FicheProduitPage`, ajouter `hubId={produit.hubId}` à l'appel du composant `HubSection` :

Avant :
```tsx
<HubSection
  form={form}
  hubData={hubData}
  hubError={hubError}
  isEditing={isEditing}
  isLoadingHub={isLoadingHub}
  isLoadingSdpc={isLoadingSdpc}
  isPatchingHub={isPatchingHub}
  isResolvingConflict={isResolvingConflict}
  patchHubError={patchHubError}
  resolveConflictError={resolveConflictError}
  sdpcData={sdpcData}
  sdpcError={sdpcError}
  onCancel={handleCancel}
  onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))}
  onEdit={() => setIsEditing(true)}
  onResolveConflict={resolveConflict}
  onSubmit={handleSubmit}
/>
```

Après — ajouter `hubId={produit.hubId}` :
```tsx
<HubSection
  form={form}
  hubData={hubData}
  hubError={hubError}
  hubId={produit.hubId}
  isEditing={isEditing}
  isLoadingHub={isLoadingHub}
  isLoadingSdpc={isLoadingSdpc}
  isPatchingHub={isPatchingHub}
  isResolvingConflict={isResolvingConflict}
  patchHubError={patchHubError}
  resolveConflictError={resolveConflictError}
  sdpcData={sdpcData}
  sdpcError={sdpcError}
  onCancel={handleCancel}
  onChange={(key, value) => setForm((current) => ({ ...current, [key]: value }))}
  onEdit={() => setIsEditing(true)}
  onResolveConflict={resolveConflict}
  onSubmit={handleSubmit}
/>
```

**Modification 2** — ajouter `hubId: number` aux props de `HubSection`.

Dans la destructuration des props de `HubSection`, ajouter `hubId` :

Avant :
```typescript
function HubSection({
  form,
  hubData,
  hubError,
  isEditing,
```

Après :
```typescript
function HubSection({
  form,
  hubData,
  hubError,
  hubId,
  isEditing,
```

Et dans le type des props, ajouter après `hubError: unknown;` :
```typescript
hubId: number;
```

**Modification 3** — message explicite quand `hubId <= 0`.

Remplacer le bloc "Données HUB non disponibles" :

Avant :
```tsx
{!isLoadingHub && !hubError && !hubData ? (
  <div className="fr-alert fr-alert--info">
    <h3 className="fr-alert__title">Donnees HUB non disponibles</h3>
    <p>Aucun enregistrement HUB n'est rattache a ce produit.</p>
  </div>
) : null}
```

Après :
```tsx
{!isLoadingHub && !hubError && !hubData ? (
  <div className="fr-alert fr-alert--info">
    <h3 className="fr-alert__title">
      {hubId > 0 ? "Donnees HUB introuvables" : "Produit non lie au catalogue HUB"}
    </h3>
    <p>
      {hubId > 0
        ? "Aucun enregistrement HUB ne correspond a cet identifiant."
        : "Ce produit n'est pas encore enrichi dans le catalogue HUB. Les donnees HUB ne sont pas disponibles."}
    </p>
  </div>
) : null}
```

---

#### Critères de validation

```powershell
$env:PATH = "C:\Users\oriel.samama\Downloads\hub-app-v2\hub-app-v2\.node;$env:PATH"
.\.node\pnpm.CMD typecheck
.\.node\pnpm.CMD --filter frontend build
.\.node\pnpm.CMD --filter backend build
```

- `typecheck` passe sans erreur
- `frontend build` passe
- `backend build` passe
- `GET /api/health/grist` répond `{ "status": "ok" }` quand Grist est accessible
- `GET /api/health/grist` répond `503 { "status": "error", ... }` quand Grist est inaccessible
- `GET /api/produits` répond `502 { "error": "..." }` si Grist échoue (plus de tableau vide silencieux)
- Au démarrage backend, les logs affichent `GRIST_BASE_URL`, `GRIST_DOC_ID`, `GRIST_API_KEY_SET`
- Sur la liste produits, les noms affichent `Cle_Source` (ex. `product:65`) quand `Nom_Affiche` est vide
- Sur la fiche d'un produit avec `hubId = 0`, le message est "Produit non lie au catalogue HUB"

#### Ce que Codex ne doit PAS faire

- Ne pas modifier `useProduitsViewModel.ts`
- Ne pas modifier `ProduitsPage.tsx` (filtres déjà en place, table inchangée)
- Ne pas toucher aux routes backend autres que `health.ts` et `produits.ts`
- Ne pas modifier le schéma des types dans `packages/shared`
- Ne pas ajouter de dépendances npm

---

### Contexte archivé — Ordre #9 (résumé)

**Ordre #9 — Filtres ProduitsPage**

### Contexte

`ProduitsPage.tsx` affiche actuellement la liste complète sans aucun moyen de la
réduire. Avec les données réelles Grist, la liste peut être longue.

On ajoute 3 filtres **côté frontend uniquement** (les données sont déjà chargées en mémoire
par React Query) :
1. **Recherche texte** sur `nom` — filtrage immédiat à la frappe
2. **Filtre statut** — `<select>` dont les options sont calculées dynamiquement depuis les
   valeurs uniques présentes dans la liste chargée
3. **Filtre source** — `<select>` dont les options sont calculées dynamiquement depuis les
   valeurs uniques de `produit.source`

Pas de changement backend. Pas de store Zustand. Tout reste dans `ProduitsPage.tsx`
avec un `useState` local.

---

### Tâches

**Fichier unique à modifier : `apps/frontend/src/presentation/pages/ProduitsPage.tsx`**

#### Étape 1 — État local des filtres

Dans `ProduitsPage`, ajouter 3 états :
```typescript
const [search, setSearch] = useState("");
const [statutFilter, setStatutFilter] = useState("");
const [sourceFilter, setSourceFilter] = useState("");
```

#### Étape 2 — Calcul des options dynamiques

Calculer les listes d'options **depuis `produits`** (après chargement React Query) :
```typescript
const statutOptions = useMemo(
  () => [...new Set(produits.map((p) => p.statut).filter(Boolean))].sort(),
  [produits]
);
const sourceOptions = useMemo(
  () => [...new Set(produits.map((p) => p.source).filter(Boolean))].sort(),
  [produits]
);
```

#### Étape 3 — Filtrage

```typescript
const produitsFiltres = useMemo(() => {
  return produits.filter((p) => {
    const matchSearch = p.nom.toLowerCase().includes(search.toLowerCase());
    const matchStatut = statutFilter === "" || p.statut === statutFilter;
    const matchSource = sourceFilter === "" || p.source === sourceFilter;
    return matchSearch && matchStatut && matchSource;
  });
}, [produits, search, statutFilter, sourceFilter]);
```

#### Étape 4 — UI des filtres (DSFR)

Ajouter un composant `ProduitsFiltres` dans le même fichier, affiché **entre le titre
et la table**. Utiliser les classes DSFR :

```tsx
function ProduitsFiltres({ ... }) {
  return (
    <div className="fr-grid-row fr-grid-row--gutters fr-mb-2w">
      {/* Recherche texte */}
      <div className="fr-col-12 fr-col-md-4">
        <div className="fr-search-bar">
          <label className="fr-label" htmlFor="search-produit">Recherche</label>
          <input
            className="fr-input"
            id="search-produit"
            placeholder="Nom du produit..."
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Filtre statut */}
      <div className="fr-col-12 fr-col-md-4">
        <div className="fr-select-group">
          <label className="fr-label" htmlFor="filter-statut">Statut</label>
          <select
            className="fr-select"
            id="filter-statut"
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
          >
            <option value="">Tous les statuts</option>
            {statutOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Filtre source */}
      <div className="fr-col-12 fr-col-md-4">
        <div className="fr-select-group">
          <label className="fr-label" htmlFor="filter-source">Source</label>
          <select
            className="fr-select"
            id="filter-source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="">Toutes les sources</option>
            {sourceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
```

#### Étape 5 — Compteur de résultats

Sous les filtres, afficher :
```tsx
<p className="fr-text--sm fr-mb-1w">
  {produitsFiltres.length} produit{produitsFiltres.length !== 1 ? "s" : ""}
  {produits.length !== produitsFiltres.length ? ` sur ${produits.length}` : ""}
</p>
```

#### Étape 6 — Passer `produitsFiltres` à `ProduitsTable`

Remplacer `produits={produits}` par `produits={produitsFiltres}` dans l'appel à `<ProduitsTable>`.

Le message "Aucun produit" de `ProduitsTable` s'affiche naturellement quand le filtre ne
correspond à rien.

---

### Critères de validation

- `pnpm typecheck` passe
- `pnpm --filter frontend build` passe
- La table affiche les produits filtrés en temps réel
- Quand aucun filtre n'est actif, tous les produits sont visibles
- Le compteur est correct

### Ce que Codex ne doit PAS faire

- Ne pas modifier `useProduitsViewModel.ts` ni `produit.mapper.ts`
- Ne pas modifier les fichiers backend
- Ne pas utiliser Zustand pour les états de filtre (useState local suffit)
- Ne pas créer de nouveau fichier — tout dans `ProduitsPage.tsx`

---

### Contexte archivé — Ordres précédents (résumé)

- **Ordres #1-3** : Bootstrap monorepo, pipeline lecture Grist, corrections mapper
- **Ordres #4-5** : Édition champs HUB, gestion conflits `source_fields` (badges ⚠️, résolution)
- **Ordre #6** : Audit trail `HISTORIQUE` — `HistoriqueService`, `addRecords`, accordéon frontend
- **Ordre #7** : Auth ProConnect OIDC — `OidcService`, plugin auth (mock dev / OIDC prod), session httpOnly, routes `/auth/*`, protection `PATCH /api/hub-produits/:hubId`, frontend `auth/me` + Zustand + AppShell déconnexion
- **Ordre #8** : K8S manifests — suppression REDIS_URL, ajout PROCONNECT_ISSUER/CLIENT_ID (ConfigMap), SESSION_SECRET (Secret + docker-compose), route `/auth` dans l'Ingress. Point ouvert : `.dockerignore` manquant (build Docker cassé avec node_modules locaux dans le contexte)
- **Ordre #9** : Filtres ProduitsPage — recherche texte `nom`, dropdowns statut/source dynamiques, filtrage `useMemo` combiné, compteur résultats, tout dans `ProduitsPage.tsx`
