import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/trackers/[id]/settings/page";
import { TRACKER } from "@/test/fixtures";

vi.mock("@/lib/records/queries", () => ({
  getTracker: vi.fn(async () => TRACKER),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
}));

describe("記録項目の設定画面", () => {
  it("見出しと、名前・フィールド・削除の操作を描画する", async () => {
    render(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(
      screen.getByRole("heading", { name: "記録項目の設定" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("名前")).toHaveValue("ベンチプレス");
    expect(screen.getByLabelText("重量の単位")).toHaveValue("kg");
    expect(
      screen.getByRole("button", { name: "アーカイブする" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "削除する" }),
    ).toBeInTheDocument();
  });
});
