import type { Period } from "@/lib/records/periods";
import type { Entry, Tracker } from "@/lib/records/types";

export const TRACKER: Tracker = {
  id: "t1",
  name: "ベンチプレス",
  cadence: "daily",
  createdAt: "2026-12-01T00:00:00Z",
  archivedAt: null,
  fields: [
    { id: "f1", name: "重量", type: "number", unit: "kg", position: 0 },
    { id: "f2", name: "回数", type: "number", unit: "回", position: 1 },
  ],
};

export function entryVersion(overrides: Partial<Entry> = {}): Entry {
  return {
    id: "v1",
    entryId: "e1",
    version: 1,
    occurredAt: "2026-12-08T22:00:00+00:00",
    timezone: "Asia/Tokyo",
    localDate: "2026-12-09",
    source: "manual",
    deleted: false,
    createdAt: "2026-12-08T22:00:05+00:00",
    values: [
      { fieldId: "f1", value: "60.0", unit: "kg" },
      { fieldId: "f2", value: "10", unit: "回" },
    ],
    ...overrides,
  };
}

export const PERIODS: Period[] = [
  { key: "2026-12-08", end: "2026-12-08", count: 0, state: "missing" },
  { key: "2026-12-09", end: "2026-12-09", count: 0, state: "pending" },
];
