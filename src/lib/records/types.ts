import type { Cadence } from "./cadence";
import type { FieldType } from "./field-type";

export interface Field {
  id: string;
  name: string;
  type: FieldType;
  /** 既定の単位。はい・いいえのフィールドは持たない */
  unit: string | null;
  position: number;
}

export interface Tracker {
  id: string;
  name: string;
  cadence: Cadence;
  createdAt: string;
  archivedAt: string | null;
  /** 表示順に並んだフィールド */
  fields: Field[];
}

export interface EntryValue {
  fieldId: string;
  /** 数値は入力された桁のままの文字列、はい・いいえは真偽値 */
  value: string | boolean;
  unit: string | null;
}

/** 記録の 1 バージョン */
export interface Entry {
  /** バージョンの ID */
  id: string;
  /** 記録の ID（バージョン間で共通） */
  entryId: string;
  version: number;
  occurredAt: string;
  timezone: string;
  localDate: string;
  source: string;
  deleted: boolean;
  createdAt: string;
  values: EntryValue[];
}
