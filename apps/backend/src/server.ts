import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { GristService } from "./services/grist.service.js";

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
  const gristService = new GristService();
  app.log.info("Grist cache warming VUE_FICHE_Produit, HUB_Catalogue_Produits, SDPC_Produits");
  void Promise.all([
    gristService.getRecords("VUE_FICHE_Produit"),
    gristService.getRecords("HUB_Catalogue_Produits"),
    gristService.getRecords("SDPC_Produits")
  ]).catch((error) => {
    app.log.warn({ error }, "Grist cache warming failed");
  });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
