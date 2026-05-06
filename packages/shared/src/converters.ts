export function toNullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") return value.trim() || null;
  return String(value);
}

export function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function toNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function toNullablePositiveNumber(value: unknown): number | null {
  const n = toNullableNumber(value);
  return n !== null && n > 0 ? n : null;
}

export function toStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  // Grist ChoiceList format: ["L", "item1", "item2"]
  const items = value.slice(1).filter((item): item is string => typeof item === "string");
  return items.length > 0 ? items : null;
}

export function toNullableBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function toStringValue(value: unknown): string {
  return String(value ?? "");
}
