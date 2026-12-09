import { describe, expect, it } from "vitest";
import { buildPeriods, periodKeyOf } from "./periods";

describe("periodKeyOf", () => {
  it("頻度ごとに日付が属する期間の始まりを返す", () => {
    expect(periodKeyOf("daily", "2026-12-09")).toBe("2026-12-09");
    expect(periodKeyOf("weekly", "2026-12-09")).toBe("2026-12-06");
    expect(periodKeyOf("monthly", "2026-12-09")).toBe("2026-12-01");
    expect(periodKeyOf("irregular", "2026-12-09")).toBe("2026-12-09");
  });
});

describe("buildPeriods", () => {
  const base = {
    today: "2026-12-09",
    startDate: "2026-12-05",
    count: 7,
  };

  it("今の期間で終わる、古い順の期間を返す", () => {
    const periods = buildPeriods({
      ...base,
      cadence: "daily",
      localDates: [],
    });
    expect(periods.map((p) => p.key)).toEqual([
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
    ]);
  });

  it("記録の件数を数え、未記録の過去の期間を欠けとする", () => {
    const periods = buildPeriods({
      ...base,
      cadence: "daily",
      localDates: ["2026-12-05", "2026-12-05", "2026-12-07"],
    });
    expect(periods.map((p) => [p.key, p.count, p.state])).toEqual([
      ["2026-12-03", 0, "outside"],
      ["2026-12-04", 0, "outside"],
      ["2026-12-05", 2, "filled"],
      ["2026-12-06", 0, "missing"],
      ["2026-12-07", 1, "filled"],
      ["2026-12-08", 0, "missing"],
      ["2026-12-09", 0, "pending"],
    ]);
  });

  it("作成前の期間でも記録があれば埋まっているとする", () => {
    const periods = buildPeriods({
      ...base,
      cadence: "daily",
      localDates: ["2026-12-03"],
    });
    expect(periods[0]).toMatchObject({ count: 1, state: "filled" });
  });

  it("週ごとに数える（日曜始まり）", () => {
    const periods = buildPeriods({
      cadence: "weekly",
      today: "2026-12-09",
      startDate: "2026-11-20",
      count: 3,
      localDates: ["2026-11-29", "2026-12-05"],
    });
    expect(periods.map((p) => [p.key, p.count, p.state])).toEqual([
      ["2026-11-22", 0, "missing"],
      ["2026-11-29", 2, "filled"],
      ["2026-12-06", 0, "pending"],
    ]);
  });

  it("月ごとに数える", () => {
    const periods = buildPeriods({
      cadence: "monthly",
      today: "2026-12-09",
      startDate: "2026-10-15",
      count: 3,
      localDates: ["2026-12-01"],
    });
    expect(periods.map((p) => [p.key, p.count, p.state])).toEqual([
      ["2026-10-01", 0, "missing"],
      ["2026-11-01", 0, "missing"],
      ["2026-12-01", 1, "filled"],
    ]);
  });

  it("不定期は欠けとして扱わない", () => {
    const periods = buildPeriods({
      ...base,
      cadence: "irregular",
      localDates: [],
    });
    expect(new Set(periods.map((p) => p.state))).toEqual(new Set(["none"]));
  });
});
