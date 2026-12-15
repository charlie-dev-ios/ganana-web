import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/app/(app)/layout";
import { requireUser } from "@/lib/auth/require-user";

vi.mock("@/lib/auth/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/today",
  useRouter: () => ({ refresh: vi.fn() }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ログイン後の画面のレイアウト", () => {
  it("ログインを求め、サイドバーと一緒に子要素を描画する", async () => {
    vi.mocked(requireUser).mockResolvedValue(
      {} as Awaited<ReturnType<typeof requireUser>>,
    );
    const { container } = render(
      await AppLayout({ children: <p>コンテンツ</p> }),
    );

    expect(requireUser).toHaveBeenCalled();
    expect(screen.getByText("コンテンツ")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="sidebar"]'),
    ).toBeInTheDocument();
  });

  it("未ログインなら描画せずリダイレクトに任せる", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(AppLayout({ children: <p>コンテンツ</p> })).rejects.toThrow(
      "NEXT_REDIRECT",
    );
  });
});
