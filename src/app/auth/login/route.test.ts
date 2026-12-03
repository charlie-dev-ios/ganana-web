// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { GET } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const signInWithOAuth = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue({
    auth: { signInWithOAuth },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
});

describe("GET /auth/login", () => {
  it("Google の認可画面へリダイレクトする", async () => {
    signInWithOAuth.mockResolvedValue({
      data: { url: "https://example.supabase.co/auth/v1/authorize?x=1" },
      error: null,
    });

    const response = await GET(
      new NextRequest("https://app.example/auth/login"),
    );

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://app.example/auth/callback" },
    });
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://example.supabase.co/auth/v1/authorize?x=1",
    );
  });

  it("認可 URL を得られなければトップへ戻してエラーを伝える", async () => {
    signInWithOAuth.mockResolvedValue({
      data: { url: null },
      error: new Error("provider is not enabled"),
    });

    const response = await GET(
      new NextRequest("https://app.example/auth/login"),
    );

    expect(response.headers.get("location")).toBe(
      "https://app.example/?auth_error=1",
    );
  });
});
