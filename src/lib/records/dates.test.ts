import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  localDateOf,
  monthStart,
  todayIn,
  weekStart,
} from "./dates";

describe("todayIn", () => {
  it("タイムゾーンでの今日の日付を返す", () => {
    const now = new Date("2026-12-08T16:30:00Z");
    expect(todayIn("Asia/Tokyo", now)).toBe("2026-12-09");
    expect(todayIn("America/Los_Angeles", now)).toBe("2026-12-08");
  });
});

describe("localDateOf", () => {
  it("時刻をタイムゾーンでの日付にする", () => {
    expect(localDateOf("2026-12-08T15:00:00Z", "Asia/Tokyo")).toBe(
      "2026-12-09",
    );
  });
});

describe("addDays", () => {
  it("月や年をまたいで日を足し引きする", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weekStart", () => {
  it("日曜日を週の始まりとする", () => {
    expect(weekStart("2026-12-09")).toBe("2026-12-06"); // 水曜 → 日曜
    expect(weekStart("2026-12-06")).toBe("2026-12-06");
    expect(weekStart("2026-12-12")).toBe("2026-12-06"); // 土曜
  });
});

describe("monthStart / addMonths", () => {
  it("月の初日を返す", () => {
    expect(monthStart("2026-12-09")).toBe("2026-12-01");
  });

  it("月を足し引きする", () => {
    expect(addMonths("2026-12-01", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-01", -1)).toBe("2025-12-01");
  });
});
