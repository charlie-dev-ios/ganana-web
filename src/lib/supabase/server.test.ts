import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "./server";

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const cookieStore = { getAll: vi.fn(), set: vi.fn() };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.mocked(cookies).mockResolvedValue(
    cookieStore as unknown as Awaited<ReturnType<typeof cookies>>,
  );
});

function cookieMethods() {
  const options = vi.mocked(createServerClient).mock.calls[0][2];
  if (!("getAll" in options.cookies) || !options.cookies.setAll) {
    throw new Error("getAll / setAll が渡されていない");
  }
  return options.cookies;
}

describe("createClient", () => {
  it("環境変数の URL と anon キーで Supabase クライアントを作る", async () => {
    await createClient();

    expect(createServerClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "anon-key",
      expect.objectContaining({
        cookieOptions: expect.objectContaining({ httpOnly: true }),
      }),
    );
  });

  it("リクエストのクッキーを読み取る", async () => {
    cookieStore.getAll.mockReturnValue([{ name: "a", value: "1" }]);
    await createClient();

    expect(await cookieMethods().getAll()).toEqual([{ name: "a", value: "1" }]);
  });

  it("セッションのクッキーをレスポンスに書き込む", async () => {
    await createClient();
    await cookieMethods().setAll?.(
      [{ name: "sb", value: "token", options: { httpOnly: true } }],
      {},
    );

    expect(cookieStore.set).toHaveBeenCalledWith("sb", "token", {
      httpOnly: true,
    });
  });

  it("クッキーを書き込めない Server Component から呼ばれても例外にしない", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("Cookies can only be modified in a Server Action");
    });
    await createClient();

    expect(() =>
      cookieMethods().setAll?.([{ name: "sb", value: "t", options: {} }], {}),
    ).not.toThrow();
  });
});
