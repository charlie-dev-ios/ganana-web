import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const getUser = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: null }, error: null });
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
});

async function renderHome(searchParams: { auth_error?: string } = {}) {
  render(await Home({ searchParams: Promise.resolve(searchParams) }));
}

describe("Home page", () => {
  it("サイトタイトルを描画する", async () => {
    await renderHome();
    expect(screen.getByRole("heading", { name: "Ganana" })).toBeInTheDocument();
  });

  it("未ログインならログインへの導線を表示する", async () => {
    await renderHome();

    expect(
      screen.getByRole("link", { name: "Google でログイン" }),
    ).toHaveAttribute("href", "/auth/login");
    expect(
      screen.queryByRole("button", { name: "ログアウト" }),
    ).not.toBeInTheDocument();
  });

  it("ログイン中ならメールアドレスとログアウトボタンを表示する", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "alice@example.com" } },
      error: null,
    });
    await renderHome();

    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    const logout = screen.getByRole("button", { name: "ログアウト" });
    expect(logout.closest("form")).toHaveAttribute("action", "/auth/logout");
    expect(logout.closest("form")).toHaveAttribute("method", "post");
  });

  it("ログインに失敗して戻ってきたらエラーを表示する", async () => {
    await renderHome({ auth_error: "1" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "ログインに失敗しました",
    );
  });

  it("通常はエラーを表示しない", async () => {
    await renderHome();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
