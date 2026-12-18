"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Cadence } from "./cadence";
import {
  batchCountSchema,
  type EntryInput,
  type EntryRevision,
  entryInputSchema,
  entryRevisionSchema,
  fieldInputSchema,
  fieldSettingsSchema,
  trackerInputSchema,
  trackerSettingsSchema,
} from "./schemas";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

interface DbError {
  code?: string;
  message: string;
}

const idSchema = z.uuid();

function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/** 検証エラーの最初のメッセージ */
function invalid(error: z.ZodError) {
  return fail(error.issues[0]?.message ?? "入力が不正です");
}

/** DB のエラーを、利用者に伝える文に変える */
function dbError(error: DbError) {
  console.error(error);
  switch (error.code) {
    case "PT409":
      return fail(
        "この記録は他の画面で更新されています。画面を読み込み直してください",
      );
    case "PT404":
      return fail("対象が見つかりません。画面を読み込み直してください");
    case "PT422":
      return fail(error.message);
    default:
      return fail("保存できませんでした。時間をおいてもう一度お試しください");
  }
}

/** 記録項目に関係する画面の表示を新しくする */
function refresh() {
  revalidatePath("/", "layout");
}

// ============================================================
// 記録項目
// ============================================================

export async function createTracker(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = trackerInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { name, cadence, fields } = parsed.data;

  const supabase = await createClient();
  const { data: tracker, error } = await supabase
    .from("trackers")
    .insert({ name, cadence: cadence as Cadence })
    .select("id")
    .single();
  if (error || !tracker) return dbError(error ?? { message: "no tracker" });

  const { error: fieldsError } = await supabase.from("tracker_fields").insert(
    fields.map((field, position) => ({
      tracker_id: tracker.id,
      name: field.name,
      unit: field.unit,
      type: field.type,
      position,
    })),
  );
  if (fieldsError) {
    // フィールドのない記録項目を残さない
    await supabase.from("trackers").delete().eq("id", tracker.id);
    return dbError(fieldsError);
  }

  refresh();
  return ok({ id: tracker.id });
}

export async function updateTracker(
  trackerId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = trackerSettingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!idSchema.safeParse(trackerId).success) return fail("記録項目が不正です");

  const supabase = await createClient();
  const { error } = await supabase
    .from("trackers")
    .update({ name: parsed.data.name, cadence: parsed.data.cadence as Cadence })
    .eq("id", trackerId);
  if (error) return dbError(error);
  refresh();
  return ok(undefined);
}

export async function setTrackerArchived(
  trackerId: string,
  archived: boolean,
): Promise<ActionResult> {
  if (!idSchema.safeParse(trackerId).success) return fail("記録項目が不正です");
  const supabase = await createClient();
  const { error } = await supabase
    .from("trackers")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", trackerId);
  if (error) return dbError(error);
  refresh();
  return ok(undefined);
}

/** 記録項目を削除する。フィールドと記録（履歴を含む）も消え、元に戻せない */
export async function deleteTracker(trackerId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(trackerId).success) return fail("記録項目が不正です");
  const supabase = await createClient();
  const { error } = await supabase
    .from("trackers")
    .delete()
    .eq("id", trackerId);
  if (error) return dbError(error);
  refresh();
  return ok(undefined);
}

// ============================================================
// フィールド
// ============================================================

async function listFieldIds(trackerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tracker_fields")
    .select("id")
    .eq("tracker_id", trackerId)
    .order("position")
    .order("created_at");
  return { supabase, fields: data ?? [], error };
}

export async function addField(
  trackerId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = fieldInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!idSchema.safeParse(trackerId).success) return fail("記録項目が不正です");

  const { supabase, fields, error } = await listFieldIds(trackerId);
  if (error) return dbError(error);
  const { error: insertError } = await supabase.from("tracker_fields").insert({
    tracker_id: trackerId,
    name: parsed.data.name,
    unit: parsed.data.unit,
    type: parsed.data.type,
    position: fields.length,
  });
  if (insertError) return dbError(insertError);
  refresh();
  return ok(undefined);
}

export async function updateField(
  fieldId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = fieldSettingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!idSchema.safeParse(fieldId).success) return fail("フィールドが不正です");

  const supabase = await createClient();
  const { error } = await supabase
    .from("tracker_fields")
    .update({ name: parsed.data.name, unit: parsed.data.unit })
    .eq("id", fieldId);
  if (error) return dbError(error);
  refresh();
  return ok(undefined);
}

/** フィールドの表示順を 1 つ上か下へ動かす */
export async function moveField(
  trackerId: string,
  fieldId: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase, fields, error } = await listFieldIds(trackerId);
  if (error) return dbError(error);

  const ids = fields.map((f) => f.id);
  const from = ids.indexOf(fieldId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return ok(undefined);
  [ids[from], ids[to]] = [ids[to], ids[from]];

  // 位置が重複していることもあるため、動かした 2 つの位置を振り直す
  for (const index of [to, from]) {
    const { error: updateError } = await supabase
      .from("tracker_fields")
      .update({ position: index })
      .eq("id", ids[index]);
    if (updateError) return dbError(updateError);
  }
  refresh();
  return ok(undefined);
}

/**
 * フィールドを削除する。値は履歴を含めて消え、値が空になる記録は記録ごと消える。
 * 記録できなくなるため、最後の 1 つは削除できない。
 */
export async function deleteField(
  trackerId: string,
  fieldId: string,
): Promise<ActionResult> {
  const { supabase, fields, error } = await listFieldIds(trackerId);
  if (error) return dbError(error);
  if (fields.length <= 1) {
    return fail(
      "最後のフィールドは削除できません。記録項目ごと削除してください",
    );
  }

  const { error: rpcError } = await supabase.rpc("delete_field", {
    p_field_id: fieldId,
  });
  if (rpcError) return dbError(rpcError);
  refresh();
  return ok(undefined);
}

// ============================================================
// 記録
// ============================================================

function toDbValues(values: EntryInput["values"]) {
  return values.map((v) => ({
    field_id: v.fieldId,
    value: v.value,
    unit: v.unit,
  }));
}

/** 記録する。count 件の同じ記録をまとめて作る（例: 同じ重量・回数の 3 セット） */
export async function recordEntry(
  input: unknown,
  count: number,
): Promise<ActionResult<{ count: number }>> {
  const parsed = entryInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const countParsed = batchCountSchema.safeParse(count);
  if (!countParsed.success) return fail("件数が不正です");

  const { trackerId, occurredAt, timezone, values } = parsed.data;
  const supabase = await createClient();
  for (let i = 0; i < countParsed.data; i++) {
    const { error } = await supabase.rpc("record_entry", {
      p_tracker_id: trackerId,
      p_occurred_at: occurredAt,
      p_timezone: timezone,
      p_values: toDbValues(values),
    });
    if (error) {
      if (i > 0) refresh();
      const message = dbError(error).error;
      return fail(
        i > 0 ? `${i} 件を記録したあと失敗しました: ${message}` : message,
      );
    }
  }
  refresh();
  return ok({ count: countParsed.data });
}

export async function reviseEntry(
  input: unknown,
): Promise<ActionResult<{ version: number }>> {
  const parsed = entryRevisionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { entryId, baseVersion, occurredAt, timezone, values }: EntryRevision =
    parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revise_entry", {
    p_entry_id: entryId,
    p_base_version: baseVersion,
    p_occurred_at: occurredAt,
    p_timezone: timezone,
    p_values: toDbValues(values),
  });
  if (error) return dbError(error);
  refresh();
  return ok({ version: data as number });
}

export async function deleteEntry(
  entryId: string,
  baseVersion: number,
): Promise<ActionResult> {
  if (!idSchema.safeParse(entryId).success) return fail("記録が不正です");
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_entry", {
    p_entry_id: entryId,
    p_base_version: baseVersion,
  });
  if (error) return dbError(error);
  refresh();
  return ok(undefined);
}
