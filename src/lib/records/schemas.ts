import { z } from "zod";
import { CADENCES } from "./cadence";
import { FIELD_TYPES } from "./field-type";

const name = z
  .string()
  .trim()
  .min(1, { error: "名前を入力してください" })
  .max(100, { error: "名前は 100 文字以内で入力してください" });

/** 空の単位は「単位なし」（null）とする */
const unit = z
  .string()
  .trim()
  .max(20, { error: "単位は 20 文字以内で入力してください" })
  .nullish()
  .transform((v) => (v ? v : null));

export const cadenceSchema = z.enum(CADENCES as [string, ...string[]], {
  error: "頻度を選んでください",
});

/** フィールドの変更。型は作成後に変えられない */
export const fieldSettingsSchema = z.object({ name, unit });

/** フィールドの作成。型を省くと数値。はい・いいえのフィールドは単位を持たない */
export const fieldInputSchema = fieldSettingsSchema
  .extend({
    type: z
      .enum(FIELD_TYPES, { error: "フィールドの型を選んでください" })
      .default("number"),
  })
  .transform((f) => (f.type === "boolean" ? { ...f, unit: null } : f));
export type FieldInput = z.infer<typeof fieldInputSchema>;

export const trackerSettingsSchema = z.object({
  name,
  cadence: cadenceSchema,
});

export const trackerInputSchema = trackerSettingsSchema.extend({
  fields: z
    .array(fieldInputSchema)
    .min(1, { error: "フィールドを 1 つ以上追加してください" }),
});
export type TrackerInput = z.infer<typeof trackerInputSchema>;

/** 全角の数字・記号を半角にする（スマホの日本語入力への配慮）。値の意味は変えない */
export function normalizeNumber(input: string): string {
  return input
    .trim()
    .replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−－ー]/g, "-");
}

const NUMBER_PATTERN = /^-?(\d+(\.\d*)?|\.\d+)$/;

/** 数値は文字列（空は未入力）、はい・いいえは真偽値で受け取る */
const entryValueSchema = z
  .object({
    fieldId: z.uuid(),
    value: z.union([z.boolean(), z.string().transform(normalizeNumber)]),
    unit,
  })
  .transform((v) => (typeof v.value === "boolean" ? { ...v, unit: null } : v));

const entryValuesSchema = z
  .array(entryValueSchema)
  .transform((values) => values.filter((v) => v.value !== ""))
  .pipe(
    z
      .array(
        z.object({
          fieldId: z.string(),
          value: z.union([
            z.boolean(),
            z
              .string()
              .regex(NUMBER_PATTERN, { error: "数値を入力してください" }),
          ]),
          unit: z.string().nullable(),
        }),
      )
      .min(1, { error: "値を 1 つ以上入力してください" }),
  );

const entryTimeSchema = {
  occurredAt: z.iso.datetime({ offset: true, error: "日時が不正です" }),
  timezone: z.string().min(1),
  values: entryValuesSchema,
};

export const entryInputSchema = z.object({
  trackerId: z.uuid(),
  ...entryTimeSchema,
});
export type EntryInput = z.infer<typeof entryInputSchema>;

export const entryRevisionSchema = z.object({
  entryId: z.uuid(),
  baseVersion: z.number().int().min(1),
  ...entryTimeSchema,
});
export type EntryRevision = z.infer<typeof entryRevisionSchema>;

/** まとめて作る記録の件数の上限 */
export const MAX_BATCH = 20;
export const batchCountSchema = z.number().int().min(1).max(MAX_BATCH);
