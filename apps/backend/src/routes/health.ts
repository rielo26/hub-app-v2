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
