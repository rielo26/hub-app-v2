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
- Page d'accueil recherche-centrée (Ordre #32) + liste produits en grille de cards filtrable (Ordre #33)
- FicheProduitPage + FicheModal + onglets + ConflictBanner + Field + Section (Ordre #34)
- Cache Grist statique + préchauffage démarrage (Ordre #35)
- Fix statut VUE-only + clearCache explicite + mode édition persiste inter-onglets (Ordre #36)
- Optimistic update post-PATCH pour affichage immédiat du statut en fiche (Ordre #38)
- Fix race condition cache GristService sur fetchs parallèles (Ordre #39)
- Fix clearCache timestamp pour bloquer les fetchs antérieurs au PATCH (Ordre #40)
- Diagnostic statut confirmé : fixes cache actifs après redémarrage propre, logs temporaires supprimés (Ordres #41-42)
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
| 32 | 2026-05-06 | Page d'accueil recherche-centrée (Lot 2) | ✅ DONE |
| 33 | 2026-05-06 | Liste produits redesign — grille de cards filtrable (Lot 3) | ✅ DONE |
| 34 | 2026-05-06 | Fiche produit redesign — modale + onglets (Lot 4) | ✅ DONE |
| 35 | 2026-05-06 | Cache Grist statique + préchauffage démarrage | ✅ DONE |
| 36 | 2026-05-06 | Fix statut + header eyebrow + mode édition inter-onglets | ✅ DONE |
| 38 | 2026-05-06 | Optimistic update post-PATCH (statut immédiat) | ✅ DONE |
| 39 | 2026-05-06 | Fix race condition cache GristService | ✅ DONE |
| 40 | 2026-05-06 | Fix clearCache timestamp race condition résiduelle | ✅ DONE |
| 41 | 2026-05-06 | Diagnostic logs temporaires bug statut refetch — fixes actifs après redémarrage propre | ✅ DONE |
| 42 | 2026-05-06 | Nettoyage logs diagnostic #41 | ✅ DONE |
| 43 | 2026-05-06 | Système d'approbation conflits SDPC + footer édition (Lots 5 + #37) | ✅ DONE |
| 44 | 2026-05-06 | Recentrage lecture fiche sur VUE_FICHE_Produit uniquement | ✅ DONE |
| 45 | 2026-05-06 | conflictDiff backend générique — VUE+HUB+SDPC cachés | ✅ DONE |

---

## Ordre en cours
