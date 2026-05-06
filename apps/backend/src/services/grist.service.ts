import type { GristRow } from "@hub/shared";
import { request } from "undici";

import { env } from "../config/env.js";

type GristRecordsResponse<TFields extends Record<string, unknown>> = {
  records: Array<GristRow<TFields>>;
};

export class GristService {
  private static readonly recordsCache = new Map<string, unknown[]>();
  private static readonly recordsCacheTimestamps = new Map<string, number>();
  private readonly cacheTtlMs = 300_000;

  async getRecords<TFields extends Record<string, unknown>>(
    tableId: string
  ): Promise<Array<GristRow<TFields>>> {
    if (this.isCacheValid(tableId)) {
      return GristService.recordsCache.get(tableId) as Array<GristRow<TFields>>;
    }

    const baseUrl = env.GRIST_BASE_URL.replace(/\/$/, "");
    const url = `${baseUrl}/api/docs/${encodeURIComponent(env.GRIST_DOC_ID)}/tables/${encodeURIComponent(tableId)}/records`;
    const fetchStartedAt = Date.now();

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
    const lastCacheWriteAt = GristService.recordsCacheTimestamps.get(tableId);
    if (lastCacheWriteAt !== undefined && lastCacheWriteAt >= fetchStartedAt) {
      return records;
    }

    GristService.recordsCache.set(tableId, records);
    const cacheWriteAt = Date.now();
    GristService.recordsCacheTimestamps.set(tableId, cacheWriteAt);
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

  clearCache(tableId: string): void {
    GristService.recordsCache.delete(tableId);
    GristService.recordsCacheTimestamps.set(tableId, Date.now());
  }

  private isCacheValid(tableId: string): boolean {
    if (!GristService.recordsCache.has(tableId)) return false;

    const insertedAt = GristService.recordsCacheTimestamps.get(tableId);
    return insertedAt !== undefined && Date.now() - insertedAt < this.cacheTtlMs;
  }

  private invalidateCache(tableId: string): void {
    this.clearCache(tableId);
  }
}
