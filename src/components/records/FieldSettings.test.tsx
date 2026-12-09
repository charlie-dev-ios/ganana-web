import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addField,
  deleteField,
  moveField,
  updateField,
} from "@/lib/records/actions";
import type { Field } from "@/lib/records/types";
import { FieldSettings } from "./FieldSettings";

vi.mock("@/lib/records/actions", () => ({
  addField: vi.fn(),
  updateField: vi.fn(),
  moveField: vi.fn(),
  deleteField: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const fields: Field[] = [
  { id: "f1", name: "重量", unit: "kg", position: 0 },
  { id: "f2", name: "回数", unit: null, position: 1 },
];

beforeEach(() => {
  vi.clearAllMocks();
  for (const fn of [addField, updateField, moveField, deleteField]) {
    vi.mocked(fn).mockResolvedValue({ ok: true, data: undefined });
  }
});

describe("FieldSettings", () => {
  it("フィールドの名前と単位を変更する", async () => {
    render(<FieldSettings trackerId="t1" fields={fields} />);
    const unit = screen.getByLabelText("回数の単位");
    await userEvent.type(unit, "回");
    await userEvent.click(screen.getByRole("button", { name: "回数を保存" }));
    expect(updateField).toHaveBeenCalledWith("f2", {
      name: "回数",
      unit: "回",
    });
  });

  it("並び順を変える。先頭は上に、末尾は下に動かせない", async () => {
    render(<FieldSettings trackerId="t1" fields={fields} />);
    expect(screen.getByRole("button", { name: "重量を上へ" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "回数を下へ" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "回数を上へ" }));
    expect(moveField).toHaveBeenCalledWith("t1", "f2", "up");
  });

  it("確認してからフィールドを削除する", async () => {
    render(<FieldSettings trackerId="t1" fields={fields} />);
    await userEvent.click(screen.getByRole("button", { name: "重量を削除" }));
    expect(screen.getByText(/元に戻せません/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "削除する" }));
    expect(deleteField).toHaveBeenCalledWith("t1", "f1");
  });

  it("フィールドが 1 つだけなら削除できない", () => {
    render(<FieldSettings trackerId="t1" fields={[fields[0]]} />);
    expect(screen.getByRole("button", { name: "重量を削除" })).toBeDisabled();
  });

  it("フィールドを追加する", async () => {
    render(<FieldSettings trackerId="t1" fields={fields} />);
    await userEvent.type(
      screen.getByLabelText("追加するフィールドの名前"),
      "RPE",
    );
    await userEvent.click(screen.getByRole("button", { name: "追加" }));
    expect(addField).toHaveBeenCalledWith("t1", { name: "RPE", unit: "" });
  });
});
