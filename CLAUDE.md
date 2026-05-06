# CLAUDE.md — point de reprise hub-app-v2

## Contexte projet

Projet `hub-app-v2`, monorepo pnpm.

- Frontend : `apps/frontend` — React, TypeScript, Vite, React Query, React Router, DSFR.
- Backend : `apps/backend` — Fastify, TypeScript, Grist API.
- Types partagés : `packages/shared`.
- Données principales dans Grist.

## Architecture fonctionnelle validée

Le frontend doit toujours afficher les informations depuis `VUE_FICHE_Produit`.

`VUE_FICHE_Produit` existe pour :
- afficher vite les informations produit ;
- profiter des formules Grist ;
- éviter les jointures backend côté lecture.

Les modifications utilisateur suivent le principe :

1. écrire dans `HUB_Catalogue_Produits` ;
2. tenter une écriture miroir dans `VUE_FICHE_Produit` quand le champ existe dans la vue ;
3. ne pas faire échouer le PATCH si la vue échoue, car l'écriture HUB reste valide.

Le modèle de source est le suivant :
- certains champs sont autoritaires côté source et non modifiables ;
- certains champs sont alimentés par la source mais restent prioritaires côté HUB, par exemple `statut` ;
- certains champs sont uniquement dans le HUB.

## Pipeline SDPC / Grist

Script principal : `scripts/synchro_sdpc.ps1`.

État cible déjà intégré :

```text
CSV SDPC Cloud
  -> SDPC_Produits_Brut
  -> SDPC_Produits avec noms CSV sanitisés
  -> HUB_Catalogue_Produits via FIELD_MAPPING
  -> VUE_FICHE_Produit par copie/mapping
```

`FIELD_MAPPING` est la source de vérité du binding entre colonnes source et champs HUB.

Points corrigés :
- création/initialisation de `FIELD_MAPPING` ;
- trim de `source`, `champ_source`, `champ_hub` au chargement ;
- `SDPC_Produits` garde les noms CSV originaux ;
- alimentation HUB dynamique via `FIELD_MAPPING` ;
- alimentation `VUE_FICHE_Produit` dynamique via `FIELD_MAPPING` ;
- étape `STATUT_MAPPING` corrigée pour trouver dynamiquement la colonne source du statut.

Derniers volumes validés :
- `SDPC_Produits` : 405 lignes ;
- `HUB_Catalogue_Produits` : 418 lignes ;
- `VUE_FICHE_Produit` : 405 lignes ;
- `STATUT_MAPPING` : 8 lignes.

Warning connu pendant sync :
- mapping SDPC ignoré si `champ_source` absent du CSV, exemple `Nom_du_projet_applicatif`.

## Backend actuel

Fichier principal : `apps/backend/src/routes/produits.ts`.

Route importante :
- `PATCH /api/hub-produits/:hubId`

Comportement attendu :
- patch d'abord `HUB_Catalogue_Produits` ;
- calcule `vuePatchFields` avec `toVueFichePatchFields(fields)` ;
- tente `patchVueFicheProduit(...)` dans un `try/catch` non fatal ;
- log warning détaillé si la vue échoue :

```ts
app.log.warn(
  { vueError, hubId, fieldsAttempted: vuePatchFields },
  "VUE_FICHE_Produit patch failed"
);
```

La recherche de la ligne `VUE_FICHE_Produit` doit rester numérique :

```ts
const vueRow = vueRecords.find((record) => Number(record.fields.Produit) === Number(hubId));
```

Mapping autorisé vers `VUE_FICHE_Produit` uniquement :

```ts
const VUE_FICHE_PATCH_FIELD_BY_HUB_FIELD: Partial<Record<string, string>> = {
  statut: "statut",
  Nom_projet: "Nom_projet",
  Contexte_projet: "Contexte_projet",
  Enjeux_projet: "Enjeux_projet",
  Acteurs_projet: "Acteurs_projet",
  Equipe_metier: "Equipe_metier",
  Product_manager: "Product_manager"
};
```

Ne pas ajouter dans cette map :
- `Acteurs_metier_SI_applicatif`
- `Product_owner`
- `Designer`
- `Architecte_SI`
- `Developpeur`
- `Production`

Ces champs sont HUB-only et ne doivent pas être patchés dans `VUE_FICHE_Produit`.

## Frontend actuel

Fichiers principaux :
- `apps/frontend/src/presentation/pages/FicheProduitPage.tsx`
- `apps/frontend/src/presentation/pages/ProduitsPage.tsx`
- `apps/frontend/src/presentation/viewmodels/useFicheProduitViewModel.ts`
- `apps/frontend/src/styles.css`

### Query invalidation

Dans `useFicheProduitViewModel.ts`, après succès d'un `patchHub`, invalider au minimum :

```ts
queryClient.invalidateQueries({ queryKey: ["produits"] });
queryClient.invalidateQueries({ queryKey: ["produit", id] });
queryClient.invalidateQueries({ queryKey: ["hub-produit", hubId] });
```

La query HUB utilise maintenant la clé :

```ts
["hub-produit", hubId]
```

Ne pas revenir à `["produit-hub", hubId]`.

### Fiche produit

La fiche produit a été refondue en modale avec :
- header ;
- statut en pill ;
- croix de fermeture ;
- onglets `Informations`, `Équipe`, `Historique` ;
- body scrollable ;
- footer fixe ;
- bouton `Modifier` ;
- en édition, boutons `Annuler` et `Enregistrer` dans le footer fixe.

La croix de fermeture est dans `FicheProduitPage.tsx`, mais elle doit appeler le `closeModal` existant de `ProduitsPage.tsx` via `Outlet context`.

Dans `ProduitsPage.tsx`, la modale rend :

```tsx
<Outlet context={{ closeModal }} />
```

Dans `FicheProduitPage.tsx`, la fermeture utilise ce contexte avec fallback vers `paths.produits`.

### Correction récente importante

Problème utilisateur constaté en mode modification :
- impossible de descendre ;
- impossible de valider la modification ;
- fenêtre visuellement décentrée/bizarre.

Correction appliquée :
- `.hub-modal` a une hauteur contrainte ;
- `.hub-modal-body` est réellement scrollable ;
- `.hub-modal-shell` et `.hub-product-panel` prennent toute la largeur/hauteur ;
- bouton `Enregistrer` est dans `.hub-modal-foot` et lié au formulaire par `form="hub-edit-form"` ;
- clic `Modifier` force l'onglet `Informations`, car le formulaire d'édition y est rendu.

Constante utilisée :

```ts
const HUB_EDIT_FORM_ID = "hub-edit-form";
```

Le formulaire :

```tsx
<form className="hub-form" id={HUB_EDIT_FORM_ID} onSubmit={onSubmit}>
```

Le bouton footer :

```tsx
<button form={HUB_EDIT_FORM_ID} type="submit">
```

## Validation récente

Commandes validées récemment :

```powershell
$env:PATH = "C:\Users\oriel.samama\Downloads\hub-app-v2\hub-app-v2\.node;$env:PATH"
.\.node\pnpm.CMD --filter frontend typecheck
.\.node\pnpm.CMD --filter backend typecheck
```

Résultat :
- frontend typecheck OK ;
- backend typecheck OK.

Serveurs récents :
- frontend : `http://localhost:5173/produits`
- backend : `http://localhost:3001`

Après fermeture de session, il faudra probablement redémarrer les serveurs.

## Règles de reprise

Avant de modifier :

1. vérifier l'état des fichiers concernés ;
2. ne pas changer la logique métier si la demande est UI ;
3. ne pas modifier `packages/shared` sauf demande explicite ;
4. ne pas contourner `VUE_FICHE_Produit` pour l'affichage ;
5. ne pas ajouter de dépendance sans demande explicite.

Pour une correction frontend fiche :
- rester dans `FicheProduitPage.tsx`, `ProduitsPage.tsx` si fermeture modale nécessaire, et `styles.css`.

Pour une correction backend PATCH :
- rester dans `apps/backend/src/routes/produits.ts`.

## Règles de développement

- **300 lignes max par fichier** : si un fichier dépasse ou risque de dépasser 300L, extraire les composants/fonctions dans des fichiers dédiés avant d'ajouter du code
- **Pas de duplication** : toute fonction utilitaire (converter, helper, formatter) utilisée dans plus d'un fichier va dans `packages/shared/src/converters.ts` ou un fichier utilitaire dédié
- **Un fichier = une responsabilité** : composant UI, hook, mapper, service, route — pas de mélange
- **Composants React = affichage uniquement** : logique métier dans les hooks (viewmodels) ou les usecases, pas dans les composants
- **Refactoring avant feature** : si le fichier cible est déjà > 300L, découper d'abord
