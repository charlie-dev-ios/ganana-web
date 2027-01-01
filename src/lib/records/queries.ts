import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Cadence } from "./cadence";
import type { FieldType } from "./field-type";
import type { Entry, Tracker } from "./types";

// numeric は JSON の数値にすると末尾の 0 などの桁が失われるため、文字列で受け取る（原則 2）
const ENTRY_COLUMNS =
  "id, entry_id, version, occurred_at, timezone, local_date, source, deleted, created_at, entry_values(field_id, value::text, boolean_value, unit)";
const TRACKER_COLUMNS =
  "id, name, cadence, created_at, archived_at, tracker_fields(id, name, type, unit, position, archived_at)";

interface TrackerRow {
  id: string;
  name: string;
  cadence: Cadence;
  created_at: string;
  archived_at: string | null;
  tracker_fields: {
    id: string;
    name: string;
    type: FieldType;
    unit: string | null;
    position: number;
    archived_at: string | null;
  }[];
}

interface EntryRow {
  id: string;
  entry_id: string;
  version: number;
  occurred_at: string;
  timezone: string;
  local_date: string;
  source: string;
  deleted: boolean;
  created_at: string;
  /** value と boolean_value は、フィールドの型に応じてどちらか一方だけを持つ */
  entry_values: {
    field_id: string;
    value: string | null;
    boolean_value: boolean | null;
    unit: string | null;
  }[];
}

export function toTracker(row: TrackerRow): Tracker {
  return {
    id: row.id,
    name: row.name,
    cadence: row.cadence,
    createdAt: row.created_at,
    archivedAt: row.archived_at,
    fields: row.tracker_fields
      .filter((f) => !f.archived_at)
      .sort((a, b) => a.position - b.position)
      .map(({ id, name, type, unit, position }) => ({
        id,
        name,
        type,
        unit,
        position,
      })),
  };
}

export function toEntry(row: EntryRow): Entry {
  return {
    id: row.id,
    entryId: row.entry_id,
    version: row.version,
    occurredAt: row.occurred_at,
    timezone: row.timezone,
    localDate: row.local_date,
    source: row.source,
    deleted: row.deleted,
    createdAt: row.created_at,
    values: row.entry_values.map((v) => ({
      fieldId: v.field_id,
      value: v.boolean_value ?? v.value ?? "",
      unit: v.unit,
    })),
  };
}

function check<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data as T;
}

export async function listTrackers({
  archived,
}: {
  archived: boolean;
}): Promise<Tracker[]> {
  const supabase = await createClient();
  const query = supabase
    .from("trackers")
    .select(TRACKER_COLUMNS)
    .order("created_at");
  const rows = check(
    await (archived
      ? query.not("archived_at", "is", null)
      : query.is("archived_at", null)),
  );
  return (rows as unknown as TrackerRow[]).map(toTracker);
}

/** 記録項目を返す。見つからなければ 404 */
export async function getTracker(trackerId: string): Promise<Tracker> {
  const supabase = await createClient();
  const result = await supabase
    .from("trackers")
    .select(TRACKER_COLUMNS)
    .eq("id", trackerId)
    .maybeSingle();
  // 不正な UUID は PostgREST が 22P02 で拒否する。見つからないものとして扱う
  if (result.error?.code === "22P02") notFound();
  const row = check(result);
  if (!row) notFound();
  return toTracker(row as unknown as TrackerRow);
}

/** fromDate 以降の、現在の記録の local_date（1 件につき 1 つ） */
export async function listEntryDates(
  trackerId: string,
  fromDate: string,
): Promise<string[]> {
  const supabase = await createClient();
  const rows = check(
    await supabase
      .from("current_entries")
      .select("local_date")
      .eq("tracker_id", trackerId)
      .gte("local_date", fromDate),
  );
  return rows.map((r) => r.local_date);
}

/** 新しい順の現在の記録 */
export async function listRecentEntries(
  trackerId: string,
  limit: number,
): Promise<Entry[]> {
  const supabase = await createClient();
  const rows = check(
    await supabase
      .from("current_entries")
      .select(ENTRY_COLUMNS)
      .eq("tracker_id", trackerId)
      .order("occurred_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return (rows as unknown as EntryRow[]).map(toEntry);
}

/** 記録の全バージョン（新しい順）。見つからなければ 404 */
export async function getEntryHistory(
  trackerId: string,
  entryId: string,
): Promise<Entry[]> {
  const supabase = await createClient();
  const result = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("tracker_id", trackerId)
    .eq("entry_id", entryId)
    .order("version", { ascending: false });
  if (result.error?.code === "22P02") notFound();
  const rows = check(result);
  if (rows.length === 0) notFound();
  return (rows as unknown as EntryRow[]).map(toEntry);
}
