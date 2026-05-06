import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";

import { FicheProduitPage, ProduitsPage } from "../presentation/pages";
import { paths } from "./paths";

export const router = createBrowserRouter([
  {
    path: paths.home,
    element: <Navigate replace to={paths.produits} />
  },
  {
    path: paths.produits,
    element: <ProduitsPage />,
    children: [
      {
        index: true,
        element: (
          <div className="hub-detail-placeholder">
            <p className="fr-text--sm">Sélectionne un produit dans la liste.</p>
          </div>
        )
      },
      {
        path: paths.produitDetail,
        element: <FicheProduitPage />
      }
    ]
  }
]);
