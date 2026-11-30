import { describe, expect, it } from "vitest";
import { getSessionCookieOptions, getSupabaseConfig } from "./config";

describe("getSupabaseConfig", () => {
  it("環境変数から Supabase の URL と anon キーを読み込む", () => {
    const config = getSupabaseConfig({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key",
    });

    expect(config).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
  });

  it("SUPABASE_URL が未設定ならエラーにする", () => {
    expect(() => getSupabaseConfig({ SUPABASE_ANON_KEY: "anon-key" })).toThrow(
      "SUPABASE_URL",
    );
  });

  it("SUPABASE_URL が URL でなければエラーにする", () => {
    expect(() =>
      getSupabaseConfig({
        SUPABASE_URL: "not-a-url",
        SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toThrow("SUPABASE_URL");
  });

  it("SUPABASE_ANON_KEY が未設定ならエラーにする", () => {
    expect(() =>
      getSupabaseConfig({ SUPABASE_URL: "https://example.supabase.co" }),
    ).toThrow("SUPABASE_ANON_KEY");
  });
});

describe("getSessionCookieOptions", () => {
  it("セッションクッキーを JavaScript から読めないようにする", () => {
    expect(getSessionCookieOptions("production")).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("本番では Secure 属性を付ける", () => {
    expect(getSessionCookieOptions("production").secure).toBe(true);
  });

  it("ローカル開発（HTTP）では Secure 属性を付けない", () => {
    expect(getSessionCookieOptions("development").secure).toBe(false);
  });
});
