import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/trackers/[id]/settings/page";

describe("記録項目の設定画面", () => {
  it("見出しを描画する", async () => {
    render(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(
      screen.getByRole("heading", { name: "記録項目の設定" }),
    ).toBeInTheDocument();
  });
});
