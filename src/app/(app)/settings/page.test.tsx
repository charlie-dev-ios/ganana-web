import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/settings/page";

describe("設定画面", () => {
  it("見出しを描画する", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { name: "設定" })).toBeInTheDocument();
  });
});
