import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/trackers/new/page";

describe("記録項目の作成画面", () => {
  it("見出しを描画する", async () => {
    render(await Page());
    expect(
      screen.getByRole("heading", { name: "記録項目の作成" }),
    ).toBeInTheDocument();
  });
});
