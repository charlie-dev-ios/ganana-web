import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/settings/page";

vi.mock("@/lib/records/viewer-timezone", () => ({
  getViewerTimezone: async () => "Asia/Tokyo",
}));

describe("設定画面", () => {
  it("見出しとタイムゾーンを表示する", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { name: "設定" })).toBeInTheDocument();
    expect(screen.getByText(/Asia\/Tokyo/)).toBeInTheDocument();
  });
});
