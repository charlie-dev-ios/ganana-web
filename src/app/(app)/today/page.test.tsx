import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/today/page";

describe("今日画面", () => {
  it("見出しを描画する", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { name: "今日" })).toBeInTheDocument();
  });
});
