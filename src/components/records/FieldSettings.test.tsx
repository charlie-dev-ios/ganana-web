import { render, screen, within } from "@testing-library/react";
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
  { id: "f1", name: "重量", type: "number", unit: "kg", position: 0 },
  { id: "f2", name: "回数", type: "number", unit: null, position: 1 },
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
    expect(addField).toHaveBeenCalledWith("t1", {
      name: "RPE",
      unit: "",
      type: "number",
    });
  });

  it("はい・いいえのフィールドを追加する。単位の欄は出さない", async () => {
    render(<FieldSettings trackerId="t1" fields={fields} />);
    await userEvent.type(
      screen.getByLabelText("追加するフィールドの名前"),
      "ストレッチした",
    );
    await userEvent.click(
      within(
        screen.getByRole("group", { name: "追加するフィールドの型" }),
      ).getByRole("button", { name: "はい・いいえ" }),
    );
    expect(screen.queryByLabelText("単位")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "追加" }));
    expect(addField).toHaveBeenCalledWith("t1", {
      name: "ストレッチした",
      unit: "",
      type: "boolean",
    });
  });

  it("はい・いいえのフィールドは型を示し、単位の欄を出さない", async () => {
    render(
      <FieldSettings
        trackerId="t1"
        fields={[
          ...fields,
          {
            id: "f3",
            name: "やった",
            type: "boolean",
            unit: null,
            position: 2,
          },
        ]}
      />,
    );
    expect(screen.queryByLabelText("やったの単位")).not.toBeInTheDocument();
    const name = screen.getByLabelText("やったの名前");
    const row = name.closest("form") as HTMLFormElement;
    expect(within(row).getByText("はい・いいえ")).toBeInTheDocument();
    await userEvent.clear(name);
    await userEvent.type(name, "ストレッチ");
    await userEvent.click(screen.getByRole("button", { name: "やったを保存" }));
    expect(updateField).toHaveBeenCalledWith("f3", {
      name: "ストレッチ",
      unit: "",
    });
  });
});
