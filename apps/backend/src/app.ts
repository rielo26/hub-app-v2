import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify from "fastify";

import { authPlugin } from "./middleware/auth.js";
import { diagnosticRoutes } from "./routes/diagnostic.js";
import { healthRoutes } from "./routes/health.js";
import { produitsRoutes } from "./routes/produits.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(helmet);
  await app.register(authPlugin);
  await app.register(healthRoutes);
  await app.register(diagnosticRoutes);
  await app.register(produitsRoutes);

  return app;
}
