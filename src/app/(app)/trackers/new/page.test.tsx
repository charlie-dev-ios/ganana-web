import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/trackers/new/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
}));

describe("記録項目の作成画面", () => {
  it("見出しと作成フォームを描画する", () => {
    render(<Page />);
    expect(
      screen.getByRole("heading", { name: "記録項目の作成" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "作成する" }),
    ).toBeInTheDocument();
  });
});
