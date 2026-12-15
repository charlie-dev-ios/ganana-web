import type { Cadence } from "./cadence";

export interface Field {
  id: string;
  name: string;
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
  /** 入力された桁のままの値 */
  value: string;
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
