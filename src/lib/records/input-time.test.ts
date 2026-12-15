import { describe, expect, it } from "vitest";
import { toDateTimeLocal, toOffsetIso } from "./input-time";

describe("toOffsetIso", () => {
  it("入力欄の日時を、タイムゾーンのオフセット付きの時刻にする", () => {
    expect(toOffsetIso("2026-12-09T07:05", "Asia/Tokyo")).toBe(
      "2026-12-09T07:05:00+09:00",
    );
    expect(toOffsetIso("2026-07-01T12:00", "America/New_York")).toBe(
      "2026-07-01T12:00:00-04:00",
    );
    expect(toOffsetIso("2026-12-09T07:05", "UTC")).toBe(
      "2026-12-09T07:05:00+00:00",
    );
  });
});

describe("toDateTimeLocal", () => {
  it("時刻を、タイムゾーンでの入力欄の値にする", () => {
    expect(toDateTimeLocal("2026-12-08T22:05:00Z", "Asia/Tokyo")).toBe(
      "2026-12-09T07:05",
    );
  });
});
