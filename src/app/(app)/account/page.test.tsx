import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AccountPage from "@/app/(app)/account/page";

vi.mock("@/lib/auth/require-user", () => ({
  requireUser: vi.fn().mockResolvedValue({
    id: "u1",
    email: "alice@example.com",
  }),
}));

describe("アカウント画面", () => {
  it("見出しとメールアドレスを表示する", async () => {
    render(await AccountPage());
    expect(
      screen.getByRole("heading", { name: "アカウント" }),
    ).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
  });

  it("ログアウトはフォームで POST する", async () => {
    render(await AccountPage());
    const logout = screen.getByRole("button", { name: "ログアウト" });
    expect(logout.closest("form")).toHaveAttribute("action", "/auth/logout");
    expect(logout.closest("form")).toHaveAttribute("method", "post");
  });
});
