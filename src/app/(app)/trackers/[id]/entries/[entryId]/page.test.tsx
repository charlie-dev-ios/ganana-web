import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/(app)/trackers/[id]/entries/[entryId]/page";

describe("記録の詳細画面", () => {
  it("見出しを描画する", async () => {
    render(
      await Page({ params: Promise.resolve({ id: "t1", entryId: "e1" }) }),
    );
    expect(
      screen.getByRole("heading", { name: "記録の詳細" }),
    ).toBeInTheDocument();
  });
});
