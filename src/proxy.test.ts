// @vitest-environment node
import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { config, proxy } from "./proxy";

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));

const getClaims = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  getClaims.mockResolvedValue({ data: null, error: null });
  vi.mocked(createServerClient).mockReturnValue({
    auth: { getClaims },
  } as unknown as ReturnType<typeof createServerClient>);
});

function cookieMethods() {
  const options = vi.mocked(createServerClient).mock.calls[0][2];
  if (!("getAll" in options.cookies) || !options.cookies.setAll) {
    throw new Error("getAll / setAll が渡されていない");
  }
  return options.cookies;
}

describe("proxy", () => {
  it("リクエストごとにセッションを検証・更新する", async () => {
    await proxy(new NextRequest("https://app.example/dashboard"));

    expect(createServerClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "anon-key",
      expect.objectContaining({
        cookieOptions: expect.objectContaining({ httpOnly: true }),
      }),
    );
    expect(getClaims).toHaveBeenCalledOnce();
  });

  it("更新されたセッションのクッキーをレスポンスに載せる", async () => {
    getClaims.mockImplementation(async () => {
      await cookieMethods().setAll?.(
        [{ name: "sb-token", value: "refreshed", options: { httpOnly: true } }],
        { "Cache-Control": "private, no-store" },
      );
      return { data: null, error: null };
    });

    const response = await proxy(
      new NextRequest("https://app.example/dashboard"),
    );

    expect(response.cookies.get("sb-token")?.value).toBe("refreshed");
    expect(response.cookies.get("sb-token")?.httpOnly).toBe(true);
    // セッションを含むレスポンスを CDN にキャッシュさせない
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("リクエストのクッキーを Supabase に渡す", async () => {
    const request = new NextRequest("https://app.example/", {
      headers: { cookie: "sb-token=current" },
    });
    await proxy(request);

    expect(await cookieMethods().getAll()).toEqual([
      { name: "sb-token", value: "current" },
    ]);
  });

  it("Supabase の設定が不正でもサイト全体を止めずにリクエストを通す", async () => {
    vi.stubEnv("SUPABASE_ANON_KEY", "");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await proxy(
      new NextRequest("https://app.example/dashboard"),
    );

    expect(response.status).toBe(200);
    expect(createServerClient).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining("SUPABASE_ANON_KEY"),
    );
  });

  it("静的ファイルには適用しない", () => {
    expect(config.matcher).toEqual([expect.stringContaining("_next/static")]);
  });
});
