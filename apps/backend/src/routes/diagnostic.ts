import type { GristRow } from "@hub/shared";
import type { FastifyInstance } from "fastify";

import { env } from "../config/env.js";
import { GristService } from "../services/grist.service.js";

const TABLES = {
  vueFicheProduit: "VUE_FICHE_Produit",
  hubCatalogueProduits: "HUB_Catalogue_Produits",
  sdpcProduits: "SDPC_Produits",
  historique: "HISTORIQUE"
} as const;

type DiagnosticFields = Record<string, unknown>;
type DiagnosticRows = Array<GristRow<DiagnosticFields>>;

export async function diagnosticRoutes(app: FastifyInstance) {
  app.get("/api/debug/diagnostic", async (_request, reply) => {
    if (env.NODE_ENV === "production") {
      return reply.code(404).send({ error: "Not found" });
    }

    const gristService = new GristService();
    const [vueFicheProduits, hubCatalogueProduits, sdpcProduits, historique] = await Promise.all([
      gristService.getRecords<DiagnosticFields>(TABLES.vueFicheProduit),
      gristService.getRecords<DiagnosticFields>(TABLES.hubCatalogueProduits),
      gristService.getRecords<DiagnosticFields>(TABLES.sdpcProduits),
      gristService.getRecords<DiagnosticFields>(TABLES.historique)
    ]);

    return {
      VUE_FICHE_Produit: {
        total: vueFicheProduits.length,
        avecHubId: countPositiveField(vueFicheProduits, "Produit"),
        avecSdpsnId: countPositiveField(vueFicheProduits, "sdpsn_id"),
        sample: sampleRows(vueFicheProduits)
      },
      HUB_Catalogue_Produits: {
        total: hubCatalogueProduits.length,
        avecRefSdpc: countPositiveField(hubCatalogueProduits, "ref_sdpc"),
        sample: sampleRows(hubCatalogueProduits)
      },
      SDPC_Produits: {
        total: sdpcProduits.length,
        sample: sampleRows(sdpcProduits)
      },
      HISTORIQUE: {
        total: historique.length,
        sample: sampleRows(historique)
      }
    };
  });
}

function sampleRows(rows: DiagnosticRows): DiagnosticRows {
  return rows.slice(0, 3);
}

function countPositiveField(rows: DiagnosticRows, fieldName: string): number {
  return rows.filter((row) => toNumber(row.fields[fieldName]) > 0).length;
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}
