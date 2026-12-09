import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue("/today");
});

function renderAppSidebar() {
  return render(
    <SidebarProvider>
      <AppSidebar />
    </SidebarProvider>,
  );
}

describe("AppSidebar", () => {
  it.each([
    ["今日", "/today"],
    ["記録項目", "/trackers"],
    ["設定", "/settings"],
    ["アカウント", "/account"],
  ])("「%s」を %s へのリンクとして描画する", (label, href) => {
    renderAppSidebar();
    expect(screen.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      href,
    );
  });

  it("サイドバーとして描画する", () => {
    const { container } = renderAppSidebar();
    expect(
      container.querySelector('[data-slot="sidebar"]'),
    ).toBeInTheDocument();
  });

  it("今いる画面の項目を現在地として示す", () => {
    renderAppSidebar();
    expect(screen.getByRole("link", { name: "今日" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "記録項目" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("下の階層にいるときも親の項目を現在地として示す", () => {
    vi.mocked(usePathname).mockReturnValue("/trackers/abc/settings");
    renderAppSidebar();
    expect(screen.getByRole("link", { name: "記録項目" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
