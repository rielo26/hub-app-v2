import type { GristRow } from "@hub/shared";
import { request } from "undici";

import { env } from "../config/env.js";

type GristRecordsResponse<TFields extends Record<string, unknown>> = {
  records: Array<GristRow<TFields>>;
};

export class GristService {
  private readonly cacheTtlMs = 30_000;
  private readonly recordsCache = new Map<string, unknown[]>();
  private readonly recordsCacheTimestamps = new Map<string, number>();

  async getRecords<TFields extends Record<string, unknown>>(
    tableId: string
  ): Promise<Array<GristRow<TFields>>> {
    if (this.isCacheValid(tableId)) {
      return this.recordsCache.get(tableId) as Array<GristRow<TFields>>;
    }

    const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables/${encodeURIComponent(tableId)}/records`;

    const response = await request(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.GRIST_API_KEY}`,
        Accept: "application/json"
      }
    });

    const bodyText = await response.body.text();

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`Grist records request failed for ${tableId}: HTTP ${response.statusCode} ${bodyText}`);
    }

    const payload = JSON.parse(bodyText) as GristRecordsResponse<TFields>;
    const records = Array.isArray(payload.records) ? payload.records : [];
    this.recordsCache.set(tableId, records);
    this.recordsCacheTimestamps.set(tableId, Date.now());
    return records;
  }

  async patchRecord(
    tableId: string,
    recordId: number,
    fields: Record<string, unknown>
  ): Promise<void> {
    const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables/${encodeURIComponent(tableId)}/records`;

    const response = await request(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${env.GRIST_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        records: [
          {
            id: recordId,
            fields
          }
        ]
      })
    });

    const bodyText = await response.body.text();

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`Grist patch request failed for ${tableId}:${recordId}: HTTP ${response.statusCode} ${bodyText}`);
    }

    this.invalidateCache(tableId);
  }

  async addRecords(tableId: string, records: Array<Record<string, unknown>>): Promise<void> {
    const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables/${encodeURIComponent(tableId)}/records`;

    const response = await request(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GRIST_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        records: records.map((fields) => ({ fields }))
      })
    });

    const bodyText = await response.body.text();

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`Grist add records request failed for ${tableId}: HTTP ${response.statusCode} ${bodyText}`);
    }

    this.invalidateCache(tableId);
  }

  async checkConnection(): Promise<void> {
    const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables`;

    const response = await request(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.GRIST_API_KEY}`,
        Accept: "application/json"
      }
    });

    const bodyText = await response.body.text();

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`Grist connection check failed: HTTP ${response.statusCode} ${bodyText}`);
    }
  }

  private isCacheValid(tableId: string): boolean {
    const insertedAt = this.recordsCacheTimestamps.get(tableId);
    return insertedAt !== undefined && Date.now() - insertedAt < this.cacheTtlMs;
  }

  private invalidateCache(tableId: string): void {
    this.recordsCache.delete(tableId);
    this.recordsCacheTimestamps.delete(tableId);
  }
}
