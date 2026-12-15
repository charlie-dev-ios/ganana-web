// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { GET } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const exchangeCodeForSession = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue({
    auth: { exchangeCodeForSession },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
});

describe("GET /auth/callback", () => {
  it("認可コードをセッションに交換して今日の画面へ進む", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(
      new NextRequest("https://app.example/auth/callback?code=abc"),
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(response.headers.get("location")).toBe("https://app.example/today");
  });

  it("交換に失敗したらエラーを伝える", async () => {
    exchangeCodeForSession.mockResolvedValue({
      error: new Error("invalid flow state"),
    });

    const response = await GET(
      new NextRequest("https://app.example/auth/callback?code=abc"),
    );

    expect(response.headers.get("location")).toBe(
      "https://app.example/?auth_error=1",
    );
  });

  it("認可コードがなければ（ユーザーが拒否した等）エラーを伝える", async () => {
    const response = await GET(
      new NextRequest("https://app.example/auth/callback?error=access_denied"),
    );

    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://app.example/?auth_error=1",
    );
  });
});
