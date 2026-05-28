import type {
  GristRow,
  HistoriqueEntry,
  ProduitHUB,
  ProduitHUBDAEditFields,
  ProduitHUBEditFields,
  ProduitSDPC,
  FieldDiff,
  StatutMapping
} from "@hub/shared";
import { FIELD_SOURCES, toNullableString } from "@hub/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { env } from "../config/env.js";
import { toHistoriqueEntry } from "../mappers/historique.mapper.js";
import { toProduitHUB } from "../mappers/produitHub.mapper.js";
import { toProduitSDPC } from "../mappers/produitSdpc.mapper.js";
import { GristService } from "../services/grist.service.js";
import { HistoriqueService } from "../services/historique.service.js";

const PRODUCT_TABLE_ID = "VUE_FICHE_Produit";
const HUB_PRODUCT_TABLE_ID = "HUB_Catalogue_Produits";
const SDPC_PRODUCT_TABLE_ID = "SDPC_Produits";
const STATUT_MAPPING_TABLE_ID = "STATUT_MAPPING";
const HISTORIQUE_TABLE_ID = "HISTORIQUE";
const SDPC_FIELD_MAP: Record<string, string> = {
  Nom_projet: "Produit",
  Contexte_projet: "Description",
  Enjeux_projet: "Indicateurs_d_impact_et_enjeux_du_produit",
  Equipe_metier: "Equipe",
  Product_manager: "Product_Manager_Chef_de_projet",
  statut: "Statut_actuel",
  Acteurs_projet: "Acteurs_projet"
};
const HUB_EDIT_FIELDS = [
  "statut",
  "Nom_projet",
  "Contexte_projet",
  "Enjeux_projet",
  "Acteurs_projet",
  "Equipe_metier",
  "Product_manager",
  "Acteurs_metier_SI_applicatif",
  "Product_owner",
  "Designer",
  "Architecte_SI",
  "Developpeur",
  "Production",
  "Services_utilises",
  "Dependances_SI",
  "Periode_standard",
  "Periode_critique",
  "Periode_charge",
  "PDMA",
  "DMIA",
  "Impact_perte_donnees",
  "Impact_defaillance",
  "Batchs"
] as const satisfies ReadonlyArray<keyof ProduitHUBEditFields>;
const HUB_DA_EDIT_FIELDS = [
  "Type_donnees",
  "Mode_echange",
  "Sensibilite_donnees",
  "Contient_fichiers",
  "Besoin_DICT_Disponibilite",
  "Besoin_DICT_Integrite",
  "Besoin_DICT_Confidentialite",
  "Besoin_DICT_Tracabilite",
  "PCA",
  "PRA",
  "Technos"
] as const satisfies ReadonlyArray<keyof ProduitHUBDAEditFields>;
const HUB_PATCH_FIELDS = [...HUB_EDIT_FIELDS, ...HUB_DA_EDIT_FIELDS, "source_fields"] as const;

type ProduitFields = Record<string, unknown>;
type ProduitRow = GristRow<ProduitFields>;
type ProduitRowWithDiff = ProduitRow & { conflictDiff?: Record<string, FieldDiff> };
type StatutMappingFields = Record<string, unknown>;
type HistoriqueQuery = {
  record_id?: string;
  table_cible?: string;
};
type ProduitHUBPatchFields = Partial<ProduitHUBEditFields> & Partial<ProduitHUBDAEditFields> & {
  source_fields?: string | null;
};

export async function produitsRoutes(app: FastifyInstance) {
  const gristService = new GristService();
  const historiqueService = new HistoriqueService(gristService, app.log);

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

  app.get("/api/statut-mapping", async (): Promise<StatutMapping[]> => {
    const records = await gristService.getRecords<StatutMappingFields>(STATUT_MAPPING_TABLE_ID);
    return records.map(toStatutMapping);
  });

  app.get<{ Params: { id: string } }>("/api/produits/:id", async (request, reply): Promise<ProduitRowWithDiff | null> => {
    let records: ProduitRow[] = [];

    try {
      records = await gristService.getRecords<ProduitFields>(PRODUCT_TABLE_ID);
    } catch (error) {
      app.log.warn({ error }, "Unable to fetch product from Grist");
    }

    const recordId = Number(request.params.id);
    const record = records.find((item) => item.id === recordId) ?? null;
    if (!record) {
      reply.code(404);
      return null;
    }

    return { ...record, conflictDiff: await buildConflictDiff(gristService, record) };
  });

  app.get<{ Params: { hubId: string } }>("/api/hub-produits/:hubId", async (request, reply): Promise<ProduitHUB | null> => {
    const hubId = Number(request.params.hubId);

    if (!Number.isInteger(hubId) || hubId <= 0) {
      reply.code(400);
      return null;
    }

    const records = await gristService.getRecords<ProduitFields>(HUB_PRODUCT_TABLE_ID);
    const record = records.find((item) => item.id === hubId);

    if (!record) {
      reply.code(404);
      return null;
    }

    return toProduitHUB(record);
  });

  app.patch<{
    Params: { hubId: string };
    Body: ProduitHUBPatchFields;
  }>("/api/hub-produits/:hubId", { preHandler: requireAuthenticated }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      reply.code(401);
      return { error: "Non authentifié" };
    }

    const hubId = Number(request.params.hubId);

    if (!Number.isInteger(hubId) || hubId <= 0) {
      reply.code(400);
      return { error: "Invalid hubId" };
    }

    const fields = sanitizeHubEditFields(request.body);

    if (Object.keys(fields).length === 0) {
      reply.code(400);
      return { error: "Body must contain at least one editable HUB field or source_fields" };
    }

    const records = await gristService.getRecords<ProduitFields>(HUB_PRODUCT_TABLE_ID);
    const record = records.find((item) => item.id === hubId);

    if (!record) {
      reply.code(404);
      return { error: "HUB product not found" };
    }

    await gristService.patchRecord(HUB_PRODUCT_TABLE_ID, hubId, fields);
    gristService.clearCache(PRODUCT_TABLE_ID);
    await historiqueService.logPatch(
      hubId,
      toNullableString(record.fields.Nom_projet) ?? `Produit #${hubId}`,
      user.email,
      record.fields,
      fields
    );

    return { success: true };
  });

  app.get<{ Params: { sdpcId: string } }>("/api/sdpc-produits/:sdpcId", async (request, reply): Promise<ProduitSDPC | null> => {
    const sdpcId = Number(request.params.sdpcId);

    if (!Number.isInteger(sdpcId) || sdpcId <= 0) {
      reply.code(400);
      return null;
    }

    let records: ProduitRow[] = [];

    try {
      records = await gristService.getRecords<ProduitFields>(SDPC_PRODUCT_TABLE_ID);
    } catch (error) {
      app.log.warn({ error }, "Unable to fetch SDPC product from Grist");
      reply.code(404);
      return null;
    }

    const record = records.find((item) => item.id === sdpcId);

    if (!record) {
      reply.code(404);
      return null;
    }

    return toProduitSDPC(record);
  });

  app.get<{ Querystring: HistoriqueQuery }>("/api/historique", async (request, reply): Promise<HistoriqueEntry[]> => {
    const recordId = Number(request.query.record_id);
    const tableCible = request.query.table_cible?.trim();

    if (!Number.isInteger(recordId) || recordId <= 0 || !tableCible) {
      reply.code(400);
      return [];
    }

    try {
      const records = await gristService.getRecords<ProduitFields>(HISTORIQUE_TABLE_ID);
      return records
        .map(toHistoriqueEntry)
        .filter((entry) => entry.record_id === recordId && entry.table_cible === tableCible)
        .sort((left, right) => right.date - left.date);
    } catch (error) {
      app.log.warn({ error, recordId, tableCible }, "Unable to fetch history from Grist");
      return [];
    }
  });
}

function toStatutMapping(row: GristRow<StatutMappingFields>): StatutMapping {
  return {
    statut_source: toNullableString(row.fields.statut_source) ?? "",
    statut_hub_suggere: toNullableString(row.fields.statut_hub_suggere)
  };
}

async function buildConflictDiff(gristService: GristService, record: ProduitRow): Promise<Record<string, FieldDiff> | undefined> {
  const hubId = Number(record.fields.Produit);
  if (!Number.isInteger(hubId) || hubId <= 0) return undefined;
  const hubRecords = await gristService.getRecords<ProduitFields>(HUB_PRODUCT_TABLE_ID);
  const hubRecord = hubRecords.find((item) => item.id === hubId);
  if (!hubRecord) return undefined;
  const refSdpc = Number(hubRecord.fields.ref_sdpc);
  if (!Number.isInteger(refSdpc) || refSdpc <= 0) return undefined;
  const sdpcRecords = await gristService.getRecords<ProduitFields>(SDPC_PRODUCT_TABLE_ID);
  const sdpcRecord = sdpcRecords.find((item) => item.id === refSdpc);
  if (!sdpcRecord) return undefined;
  const sourceFields = parseSourceFields(toNullableString(hubRecord.fields.source_fields));
  return Object.keys(sourceFields).reduce<Record<string, FieldDiff>>((diff, hubKey) => {
    const sdpcKey = SDPC_FIELD_MAP[hubKey];
    if (!sdpcKey) return diff;
    const hub = toNullableString(hubRecord.fields[hubKey]);
    const sdpc = toNullableString(sdpcRecord.fields[sdpcKey]);
    const lock = FIELD_SOURCES[hubKey]?.lock ?? "source-priority";
    const conflict = lock === "hub-master"
      ? hub !== null && sdpc !== null && hub !== sdpc
      : false;
    diff[hubKey] = { hub, sdpc, source: sourceFields[hubKey] ?? "SDPC", conflict, lock };
    return diff;
  }, {});
}

function parseSourceFields(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].trim() !== ""
    ));
  } catch { return {}; }
}

async function requireAuthenticated(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) { reply.code(401); return reply.send({ error: "Non authentifié" }); }
}

function sanitizeHubEditFields(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  const bodyRecord = body as Record<string, unknown>;
  const fields: Record<string, unknown> = {};
  for (const field of HUB_PATCH_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(bodyRecord, field)) {
      fields[field] = bodyRecord[field];
    }
  }
  return fields;
}
