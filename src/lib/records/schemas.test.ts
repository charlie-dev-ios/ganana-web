import { describe, expect, it } from "vitest";
import {
  entryInputSchema,
  fieldInputSchema,
  normalizeNumber,
  trackerInputSchema,
} from "./schemas";

const FIELD_ID = "11111111-1111-4111-8111-111111111111";
const TRACKER_ID = "22222222-2222-4222-8222-222222222222";

describe("trackerInputSchema", () => {
  it("名前・頻度・フィールドを受け付け、空の単位は null にする", () => {
    const result = trackerInputSchema.parse({
      name: " ベンチプレス ",
      cadence: "daily",
      fields: [
        { name: "重量", unit: "kg" },
        { name: "回数", unit: "" },
      ],
    });
    expect(result).toEqual({
      name: "ベンチプレス",
      cadence: "daily",
      fields: [
        { name: "重量", unit: "kg", type: "number" },
        { name: "回数", unit: null, type: "number" },
      ],
    });
  });

  it("はい・いいえのフィールドを受け付け、単位は持たせない", () => {
    const result = trackerInputSchema.parse({
      name: "ストレッチ",
      cadence: "daily",
      fields: [{ name: "やった", unit: "回", type: "boolean" }],
    });
    expect(result.fields).toEqual([
      { name: "やった", unit: null, type: "boolean" },
    ]);
  });

  it("未知の型は拒否する", () => {
    expect(
      trackerInputSchema.safeParse({
        name: "メモ",
        cadence: "daily",
        fields: [{ name: "本文", unit: "", type: "text" }],
      }).success,
    ).toBe(false);
  });

  it("フィールドが 1 つもなければ拒否する", () => {
    expect(
      trackerInputSchema.safeParse({
        name: "体重",
        cadence: "daily",
        fields: [],
      }).success,
    ).toBe(false);
  });

  it("名前が空なら拒否する", () => {
    expect(
      trackerInputSchema.safeParse({
        name: " ",
        cadence: "daily",
        fields: [{ name: "体重", unit: "kg" }],
      }).success,
    ).toBe(false);
  });

  it("未知の頻度は拒否する", () => {
    expect(
      trackerInputSchema.safeParse({
        name: "体重",
        cadence: "hourly",
        fields: [{ name: "体重", unit: "kg" }],
      }).success,
    ).toBe(false);
  });
});

describe("fieldInputSchema", () => {
  it("21 文字以上の単位は拒否する", () => {
    expect(
      fieldInputSchema.safeParse({ name: "体重", unit: "a".repeat(21) })
        .success,
    ).toBe(false);
  });
});

describe("normalizeNumber", () => {
  it("全角の数字・記号を半角にし、前後の空白を除く", () => {
    expect(normalizeNumber(" ７０．５０ ")).toBe("70.50");
    expect(normalizeNumber("−３")).toBe("-3");
  });
});

describe("entryInputSchema", () => {
  const valid = {
    trackerId: TRACKER_ID,
    occurredAt: "2026-12-09T07:00:00+09:00",
    timezone: "Asia/Tokyo",
    values: [{ fieldId: FIELD_ID, value: "70.50", unit: "kg" }],
  };

  it("入力された桁のまま値を受け付ける", () => {
    const result = entryInputSchema.parse(valid);
    expect(result.values).toEqual([
      { fieldId: FIELD_ID, value: "70.50", unit: "kg" },
    ]);
  });

  it("空の値は除き、0 は値として残す", () => {
    const result = entryInputSchema.parse({
      ...valid,
      values: [
        { fieldId: FIELD_ID, value: "0", unit: "" },
        {
          fieldId: "33333333-3333-4333-8333-333333333333",
          value: "",
          unit: "回",
        },
      ],
    });
    expect(result.values).toEqual([
      { fieldId: FIELD_ID, value: "0", unit: null },
    ]);
  });

  it("はい・いいえの値を真偽値のまま受け付ける。いいえ（false）も値として残す", () => {
    const result = entryInputSchema.parse({
      ...valid,
      values: [
        { fieldId: FIELD_ID, value: false, unit: "" },
        {
          fieldId: "33333333-3333-4333-8333-333333333333",
          value: true,
          unit: null,
        },
      ],
    });
    expect(result.values).toEqual([
      { fieldId: FIELD_ID, value: false, unit: null },
      {
        fieldId: "33333333-3333-4333-8333-333333333333",
        value: true,
        unit: null,
      },
    ]);
  });

  it("値が 1 つもなければ拒否する", () => {
    const result = entryInputSchema.safeParse({
      ...valid,
      values: [{ fieldId: FIELD_ID, value: " ", unit: "kg" }],
    });
    expect(result.success).toBe(false);
  });

  it.each(["abc", "1,000", "1e3", "--1"])("数値でない「%s」は拒否する", (v) => {
    const result = entryInputSchema.safeParse({
      ...valid,
      values: [{ fieldId: FIELD_ID, value: v, unit: "kg" }],
    });
    expect(result.success).toBe(false);
  });

  it("日時はタイムゾーンのオフセット付きのみ受け付ける", () => {
    expect(
      entryInputSchema.safeParse({ ...valid, occurredAt: "2026-12-09T07:00" })
        .success,
    ).toBe(false);
  });
});
