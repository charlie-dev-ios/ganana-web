import { describe, expect, it } from "vitest";
import { toEntry, toTracker } from "./queries";

describe("toTracker", () => {
  it("フィールドを表示順に並べ、アーカイブしたフィールドを除く", () => {
    const tracker = toTracker({
      id: "t1",
      name: "筋トレ",
      cadence: "daily",
      created_at: "2026-12-01T00:00:00Z",
      archived_at: null,
      tracker_fields: [
        {
          id: "f2",
          name: "回数",
          type: "number",
          unit: null,
          position: 1,
          archived_at: null,
        },
        {
          id: "f1",
          name: "重量",
          type: "number",
          unit: "kg",
          position: 0,
          archived_at: null,
        },
        {
          id: "f3",
          name: "旧",
          type: "boolean",
          unit: null,
          position: 2,
          archived_at: "2026-12-02T00:00:00Z",
        },
      ],
    });
    expect(tracker.fields.map((f) => f.id)).toEqual(["f1", "f2"]);
    expect(tracker.fields[0]).toEqual({
      id: "f1",
      name: "重量",
      type: "number",
      unit: "kg",
      position: 0,
    });
    expect(tracker.createdAt).toBe("2026-12-01T00:00:00Z");
  });
});

describe("toEntry", () => {
  it("値を文字列のまま扱う", () => {
    const entry = toEntry({
      id: "v1",
      entry_id: "e1",
      version: 2,
      occurred_at: "2026-12-09T07:00:00+09:00",
      timezone: "Asia/Tokyo",
      local_date: "2026-12-09",
      source: "manual",
      deleted: false,
      created_at: "2026-12-09T07:01:00+09:00",
      entry_values: [
        { field_id: "f1", value: "70.50", boolean_value: null, unit: "kg" },
      ],
    });
    expect(entry).toMatchObject({
      entryId: "e1",
      version: 2,
      localDate: "2026-12-09",
      values: [{ fieldId: "f1", value: "70.50", unit: "kg" }],
    });
  });

  it("はい・いいえの値を真偽値として扱う", () => {
    const entry = toEntry({
      id: "v1",
      entry_id: "e1",
      version: 1,
      occurred_at: "2026-12-09T07:00:00+09:00",
      timezone: "Asia/Tokyo",
      local_date: "2026-12-09",
      source: "manual",
      deleted: false,
      created_at: "2026-12-09T07:01:00+09:00",
      entry_values: [
        { field_id: "f1", value: null, boolean_value: false, unit: null },
      ],
    });
    expect(entry.values).toEqual([{ fieldId: "f1", value: false, unit: null }]);
  });
});
