import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmButton } from "./ConfirmButton";

describe("ConfirmButton", () => {
  it("確認してから操作を実行する", async () => {
    const onConfirm = vi.fn().mockResolvedValue({ ok: true, data: undefined });
    render(
      <ConfirmButton
        label="削除"
        title="削除しますか？"
        description="元に戻せません"
        confirmLabel="削除する"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "削除" }));
    expect(screen.getByText("元に戻せません")).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "削除する" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("失敗したら、ダイアログの中にエラーを表示する", async () => {
    const onConfirm = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "削除できませんでした" });
    render(
      <ConfirmButton
        label="削除"
        title="削除しますか？"
        description="元に戻せません"
        confirmLabel="削除する"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "削除" }));
    await userEvent.click(screen.getByRole("button", { name: "削除する" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "削除できませんでした",
    );
  });
});
