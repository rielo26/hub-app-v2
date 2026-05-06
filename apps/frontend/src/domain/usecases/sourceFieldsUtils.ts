import type {
  FieldConflictState,
  ProduitHUBEditFields,
  ProduitSDPCOverlapFields,
  SourceFields
} from "@hub/shared";

export function parseSourceFields(raw: string | null): SourceFields {
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.entries(parsed).reduce<SourceFields>((acc, [key, value]) => {
      if (typeof value === "string" && value.trim()) {
        acc[key] = value;
      }
      return acc;
    }, {});
  } catch {
    return {};
  }
}

export function getFieldConflictState(
  fieldKey: keyof ProduitHUBEditFields,
  hubValue: string | null,
  sdpcValues: Partial<ProduitSDPCOverlapFields>,
  sourceFields: SourceFields
): FieldConflictState {
  const sourceName = sourceFields[fieldKey];
  if (!sourceName) return { kind: "ok" };

  const sourceValue = normalizeNullableString(sdpcValues[fieldKey as keyof ProduitSDPCOverlapFields]);
  const normalizedHubValue = normalizeNullableString(hubValue);

  if (normalizedHubValue === sourceValue) {
    return { kind: "source-managed", sourceName };
  }

  return { kind: "conflict", sourceName, sourceValue };
}

function normalizeNullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") return value.trim() || null;
  return String(value);
}
