import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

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
  });

  it("ログイン中なら今日の画面へリダイレクトする", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "alice@example.com" } },
      error: null,
    });

    await expect(renderHome()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/today");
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
