import type { Database } from "@/lib/supabase/database.types";

export type FieldType = Database["public"]["Enums"]["field_type"];

export const FIELD_TYPES = [
  "number",
  "boolean",
] as const satisfies readonly FieldType[];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  number: "数値",
  boolean: "はい・いいえ",
};

/** はい・いいえの値の表示 */
export const BOOLEAN_LABELS = { true: "はい", false: "いいえ" } as const;

export const FIELD_TYPE_OPTIONS = FIELD_TYPES.map((value) => ({
  value,
  label: FIELD_TYPE_LABELS[value],
}));

export const BOOLEAN_OPTIONS = [
  { value: true, label: BOOLEAN_LABELS.true },
  { value: false, label: BOOLEAN_LABELS.false },
] as const;
