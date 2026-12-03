// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const signOut = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  signOut.mockResolvedValue({ error: null });
  vi.mocked(createClient).mockResolvedValue({
    auth: { signOut },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
});

describe("POST /auth/logout", () => {
  it("セッションを破棄してトップへ戻す", async () => {
    const response = await POST(
      new NextRequest("https://app.example/auth/logout", { method: "POST" }),
    );

    expect(signOut).toHaveBeenCalledOnce();
    // フォーム送信（POST）の後は GET で遷移させる
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://app.example/");
  });
});
