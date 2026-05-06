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
