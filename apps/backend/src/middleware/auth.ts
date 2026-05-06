import cookie from "@fastify/cookie";
import session from "@fastify/session";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { randomUUID } from "node:crypto";

import { env } from "../config/env.js";
import { OidcService } from "../services/oidc.service.js";

export type HubUser = {
  id: string;
  email: string;
  role: "owner" | "editor" | "viewer";
};

type AuthCallbackQuery = Record<string, string | undefined>;

const DEV_USER: HubUser = {
  id: "dev",
  email: "dev@local",
  role: "editor"
};

declare module "fastify" {
  interface FastifyRequest {
    user: HubUser | null;
  }

  interface Session {
    oidcNonce?: string;
    oidcState?: string;
    user?: HubUser;
  }
}

async function authPluginImpl(app: FastifyInstance) {
  app.decorateRequest("user", null);

  if (env.NODE_ENV !== "production") {
    app.addHook("preHandler", async (request) => {
      request.user = DEV_USER;
    });

    registerDevelopmentAuthRoutes(app);
    return;
  }

  await app.register(cookie);
  await app.register(session, {
    cookie: {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: "auto"
    },
    cookieName: "hub.sid",
    saveUninitialized: false,
    secret: env.SESSION_SECRET
  });

  const oidcService = new OidcService();
  await oidcService.discover();

  app.addHook("preHandler", async (request) => {
    request.user = request.session.user ?? null;
  });

  app.get("/auth/login", async (request, reply) => {
    const state = randomUUID();
    const nonce = randomUUID();

    request.session.oidcState = state;
    request.session.oidcNonce = nonce;

    return reply.redirect(oidcService.buildAuthorizationUrl(state, nonce));
  });

  app.get<{ Querystring: AuthCallbackQuery }>("/auth/callback", async (request, reply) => {
    const state = request.session.oidcState;
    const nonce = request.session.oidcNonce;

    if (!state || !nonce) {
      reply.code(400);
      return { error: "OIDC session state is missing" };
    }

    try {
      const proConnectUser = await oidcService.exchangeCode(request.query, state, nonce);
      request.session.user = {
        id: proConnectUser.sub,
        email: proConnectUser.email,
        role: "editor"
      };
      delete request.session.oidcState;
      delete request.session.oidcNonce;
      await request.session.save();

      return reply.redirect("/");
    } catch (error) {
      app.log.warn({ error }, "ProConnect callback failed");
      reply.code(401);
      return { error: "Authentication failed" };
    }
  });

  app.get("/auth/me", async (request, reply) => {
    if (!request.user) {
      reply.code(401);
      return { error: "Non authentifié" };
    }

    return request.user;
  });

  app.get("/auth/logout", async (request, reply) => {
    await request.session.destroy();
    return reply.redirect("/");
  });
}

function registerDevelopmentAuthRoutes(app: FastifyInstance) {
  app.get("/auth/login", async (_request, reply) => reply.redirect("/"));
  app.get("/auth/callback", async (_request, reply) => reply.redirect("/"));
  app.get("/auth/me", async () => DEV_USER);
  app.get("/auth/logout", async (_request, reply) => reply.redirect("/"));
}

export const authPlugin = fp(authPluginImpl, {
  name: "auth-plugin"
});
