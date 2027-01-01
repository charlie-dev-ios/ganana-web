import { describe, expect, it } from "vitest";
import {
  formatDateTime,
  formatPeriodLabel,
  formatTime,
  formatValue,
} from "./format";

describe("formatValue", () => {
  it("値と単位を並べる。値は入力された桁のまま", () => {
    expect(formatValue("70.50", "kg")).toBe("70.50 kg");
    expect(formatValue("8", null)).toBe("8");
  });

  it("はい・いいえの値を言葉で表す", () => {
    expect(formatValue(true, null)).toBe("はい");
    expect(formatValue(false, null)).toBe("いいえ");
  });
});

describe("formatDateTime / formatTime", () => {
  it("記録したタイムゾーンで表示する", () => {
    expect(formatDateTime("2026-12-08T22:05:00Z", "Asia/Tokyo")).toBe(
      "2026/12/09 07:05",
    );
    expect(formatTime("2026-12-08T22:05:00Z", "Asia/Tokyo")).toBe("07:05");
  });
});

describe("formatPeriodLabel", () => {
  it("頻度に合わせた期間の表示にする", () => {
    expect(formatPeriodLabel("daily", "2026-12-09")).toBe("12/9(水)");
    expect(formatPeriodLabel("weekly", "2026-12-06")).toBe("12/6〜");
    expect(formatPeriodLabel("monthly", "2026-12-01")).toBe("2026年12月");
  });
});
