export class CacheService {
  async get<TValue>(_key: string): Promise<TValue | null> {
    return null;
  }

  async set<TValue>(_key: string, _value: TValue, _ttlSeconds?: number): Promise<void> {
    return undefined;
  }

  async invalidate(_key: string): Promise<void> {
    return undefined;
  }
}
