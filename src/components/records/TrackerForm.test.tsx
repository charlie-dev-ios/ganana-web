import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTracker } from "@/lib/records/actions";
import { TrackerForm } from "./TrackerForm";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/records/actions", () => ({ createTracker: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createTracker).mockResolvedValue({ ok: true, data: { id: "t1" } });
});

describe("TrackerForm", () => {
  it("名前・頻度・複数のフィールドで記録項目を作り、詳細へ進む", async () => {
    render(<TrackerForm />);
    await userEvent.type(screen.getByLabelText("名前"), "ベンチプレス");
    await userEvent.type(screen.getByLabelText("フィールド 1 の名前"), "重量");
    await userEvent.type(screen.getByLabelText("フィールド 1 の単位"), "kg");
    await userEvent.click(
      screen.getByRole("button", { name: "フィールドを追加" }),
    );
    await userEvent.type(screen.getByLabelText("フィールド 2 の名前"), "回数");
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));

    expect(createTracker).toHaveBeenCalledWith({
      name: "ベンチプレス",
      cadence: "daily",
      fields: [
        { name: "重量", unit: "kg" },
        { name: "回数", unit: "" },
      ],
    });
    expect(push).toHaveBeenCalledWith("/trackers/t1");
  });

  it("フィールドを取り除ける。最後の 1 つは取り除けない", async () => {
    render(<TrackerForm />);
    expect(
      screen.getByRole("button", { name: "フィールド 1 を削除" }),
    ).toBeDisabled();
    await userEvent.click(
      screen.getByRole("button", { name: "フィールドを追加" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "フィールド 2 を削除" }),
    );
    expect(
      screen.queryByLabelText("フィールド 2 の名前"),
    ).not.toBeInTheDocument();
  });

  it("失敗したらエラーを表示する", async () => {
    vi.mocked(createTracker).mockResolvedValue({
      ok: false,
      error: "名前を入力してください",
    });
    render(<TrackerForm />);
    await userEvent.click(screen.getByRole("button", { name: "作成する" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "名前を入力してください",
    );
    expect(push).not.toHaveBeenCalled();
  });
});
