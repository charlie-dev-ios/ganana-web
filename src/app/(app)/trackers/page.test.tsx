import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/trackers/page";

describe("記録項目画面", () => {
  it("見出しを描画する", async () => {
    render(await Page());
    expect(
      screen.getByRole("heading", { name: "記録項目" }),
    ).toBeInTheDocument();
  });

  it("記録項目の作成画面へのリンクを置く", async () => {
    render(await Page());
    expect(
      screen.getByRole("link", { name: "記録項目を作成" }),
    ).toHaveAttribute("href", "/trackers/new");
  });
});
