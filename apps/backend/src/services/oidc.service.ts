import { Issuer } from "openid-client";
import type { CallbackParamsType, Client } from "openid-client";

import { env } from "../config/env.js";

type ProConnectUser = {
  sub: string;
  email: string;
};

export class OidcService {
  private client: Client | null = null;

  async discover(): Promise<void> {
    const issuerUrl = env.PROCONNECT_ISSUER;
    const clientId = env.PROCONNECT_CLIENT_ID;
    const clientSecret = env.PROCONNECT_CLIENT_SECRET;

    if (!issuerUrl || !clientId || !clientSecret) {
      throw new Error("ProConnect OIDC environment is incomplete.");
    }

    const issuer = await Issuer.discover(issuerUrl);
    this.client = new issuer.Client({
      client_id: clientId,
      client_secret: clientSecret
    });
  }

  buildAuthorizationUrl(state: string, nonce: string): string {
    return this.getClient().authorizationUrl({
      nonce,
      scope: "openid email",
      state
    });
  }

  async exchangeCode(
    callbackParams: unknown,
    state: string,
    nonce: string
  ): Promise<ProConnectUser> {
    const tokenSet = await this.getClient().callback(
      undefined,
      this.toCallbackParams(callbackParams),
      { nonce, state }
    );
    const claims = tokenSet.claims();

    if (!claims.sub || typeof claims.email !== "string" || !claims.email) {
      throw new Error("ProConnect id_token does not contain required sub and email claims.");
    }

    return {
      sub: claims.sub,
      email: claims.email
    };
  }

  private getClient(): Client {
    if (!this.client) {
      throw new Error("OIDC client has not been discovered.");
    }

    return this.client;
  }

  private toCallbackParams(callbackParams: unknown): CallbackParamsType {
    if (!callbackParams || typeof callbackParams !== "object" || Array.isArray(callbackParams)) {
      return {};
    }

    return callbackParams as CallbackParamsType;
  }
}
