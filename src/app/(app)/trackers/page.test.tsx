import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/trackers/page";
import { listTrackers } from "@/lib/records/queries";
import { TRACKER } from "@/test/fixtures";

vi.mock("@/lib/records/queries", () => ({ listTrackers: vi.fn() }));

beforeEach(() => {
  vi.mocked(listTrackers).mockResolvedValue([TRACKER]);
});

async function renderPage(view?: string) {
  render(await Page({ searchParams: Promise.resolve({ view }) }));
}

describe("記録項目画面", () => {
  it("見出しと、作成画面へのリンクを描画する", async () => {
    await renderPage();
    expect(
      screen.getByRole("heading", { name: "記録項目" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "記録項目を作成" }),
    ).toHaveAttribute("href", "/trackers/new");
  });

  it("使用中の記録項目を、詳細へのリンクとフィールドとともに並べる", async () => {
    await renderPage();
    expect(listTrackers).toHaveBeenCalledWith({ archived: false });
    expect(screen.getByRole("link", { name: "ベンチプレス" })).toHaveAttribute(
      "href",
      "/trackers/t1",
    );
    expect(screen.getByText("重量 (kg)、回数 (回)")).toBeInTheDocument();
  });

  it("アーカイブのタブではアーカイブした記録項目を並べる", async () => {
    vi.mocked(listTrackers).mockResolvedValue([]);
    await renderPage("archived");
    expect(listTrackers).toHaveBeenCalledWith({ archived: true });
    expect(
      screen.getByText("アーカイブした記録項目はありません"),
    ).toBeInTheDocument();
  });
});
