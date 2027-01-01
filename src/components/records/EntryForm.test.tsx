import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordEntry, reviseEntry } from "@/lib/records/actions";
import type { Entry, Tracker } from "@/lib/records/types";
import { EntryForm } from "./EntryForm";

vi.mock("@/lib/records/actions", () => ({
  recordEntry: vi.fn(),
  reviseEntry: vi.fn(),
}));
vi.mock("@/lib/records/input-time", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/records/input-time")>()),
  browserTimezone: () => "Asia/Tokyo",
}));

const tracker: Tracker = {
  id: "t1",
  name: "ベンチプレス",
  cadence: "daily",
  createdAt: "2026-12-01T00:00:00Z",
  archivedAt: null,
  fields: [
    { id: "f1", name: "重量", type: "number", unit: "kg", position: 0 },
    { id: "f2", name: "回数", type: "number", unit: "回", position: 1 },
  ],
};

const lastEntry: Entry = {
  id: "v1",
  entryId: "e1",
  version: 1,
  occurredAt: "2026-12-08T07:00:00+09:00",
  timezone: "Asia/Tokyo",
  localDate: "2026-12-08",
  source: "manual",
  deleted: false,
  createdAt: "2026-12-08T07:00:00+09:00",
  values: [
    { fieldId: "f1", value: "60.0", unit: "kg" },
    { fieldId: "f2", value: "10", unit: "回" },
  ],
};

/** はい・いいえのフィールドを持つ記録項目 */
const habit: Tracker = {
  ...tracker,
  id: "t2",
  name: "ストレッチ",
  fields: [
    { id: "b1", name: "やった", type: "boolean", unit: null, position: 0 },
    { id: "f3", name: "時間", type: "number", unit: "分", position: 1 },
  ],
};

const onDone = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(recordEntry).mockResolvedValue({ ok: true, data: { count: 1 } });
  vi.mocked(reviseEntry).mockResolvedValue({ ok: true, data: { version: 2 } });
});

describe("EntryForm", () => {
  it("フィールドごとの入力欄を、既定の単位とともに表示する", () => {
    render(<EntryForm tracker={tracker} onDone={onDone} />);
    expect(screen.getByLabelText("重量")).toHaveValue("");
    expect(screen.getByLabelText("重量の単位")).toHaveValue("kg");
    expect(screen.getByLabelText("回数の単位")).toHaveValue("回");
  });

  it("前回の値を入れられる", async () => {
    render(
      <EntryForm tracker={tracker} lastEntry={lastEntry} onDone={onDone} />,
    );
    await userEvent.click(screen.getByRole("button", { name: /前回の値/ }));
    expect(screen.getByLabelText("重量")).toHaveValue("60.0");
    expect(screen.getByLabelText("回数")).toHaveValue("10");
  });

  it("入力した値と日時、件数で記録する", async () => {
    render(
      <EntryForm tracker={tracker} defaultDate="2026-12-05" onDone={onDone} />,
    );
    await userEvent.type(screen.getByLabelText("重量"), "62.5");
    await userEvent.type(screen.getByLabelText("回数"), "8");
    const date = screen.getByLabelText("日時");
    expect((date as HTMLInputElement).value).toMatch(/^2026-12-05T/);
    await userEvent.clear(date);
    await userEvent.type(date, "2026-12-05T07:30");
    const count = screen.getByLabelText("件数");
    await userEvent.clear(count);
    await userEvent.type(count, "3");
    await userEvent.click(screen.getByRole("button", { name: "記録する" }));

    expect(recordEntry).toHaveBeenCalledWith(
      {
        trackerId: "t1",
        occurredAt: "2026-12-05T07:30:00+09:00",
        timezone: "Asia/Tokyo",
        values: [
          { fieldId: "f1", value: "62.5", unit: "kg" },
          { fieldId: "f2", value: "8", unit: "回" },
        ],
      },
      3,
    );
    expect(onDone).toHaveBeenCalled();
  });

  it("失敗したらエラーを表示し、閉じない", async () => {
    vi.mocked(recordEntry).mockResolvedValue({
      ok: false,
      error: "値を 1 つ以上入力してください",
    });
    render(<EntryForm tracker={tracker} onDone={onDone} />);
    await userEvent.click(screen.getByRole("button", { name: "記録する" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "値を 1 つ以上入力してください",
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it("編集では今の値を入れ、もとにしたバージョンを渡す", async () => {
    render(<EntryForm tracker={tracker} entry={lastEntry} onDone={onDone} />);
    expect(screen.getByLabelText("重量")).toHaveValue("60.0");
    expect(screen.queryByLabelText("件数")).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("重量"));
    await userEvent.type(screen.getByLabelText("重量"), "65");
    await userEvent.click(screen.getByRole("button", { name: "保存する" }));

    expect(reviseEntry).toHaveBeenCalledWith({
      entryId: "e1",
      baseVersion: 1,
      occurredAt: "2026-12-08T07:00:00+09:00",
      timezone: "Asia/Tokyo",
      values: [
        { fieldId: "f1", value: "65", unit: "kg" },
        { fieldId: "f2", value: "10", unit: "回" },
      ],
    });
  });

  describe("はい・いいえのフィールド", () => {
    it("はい・いいえを選んで記録する。単位の欄はない", async () => {
      render(<EntryForm tracker={habit} onDone={onDone} />);
      expect(screen.queryByLabelText("やったの単位")).not.toBeInTheDocument();
      const group = screen.getByRole("group", { name: "やった" });
      const no = within(group).getByRole("button", { name: "いいえ" });
      expect(no).toHaveAttribute("aria-pressed", "false");
      await userEvent.click(no);
      expect(no).toHaveAttribute("aria-pressed", "true");
      await userEvent.click(screen.getByRole("button", { name: "記録する" }));

      expect(recordEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          trackerId: "t2",
          values: [
            { fieldId: "b1", value: false, unit: "" },
            { fieldId: "f3", value: "", unit: "分" },
          ],
        }),
        1,
      );
    });

    it("選んだほうをもう一度押すと、未入力に戻る", async () => {
      render(<EntryForm tracker={habit} onDone={onDone} />);
      const group = screen.getByRole("group", { name: "やった" });
      const yes = within(group).getByRole("button", { name: "はい" });
      await userEvent.click(yes);
      await userEvent.click(yes);
      expect(yes).toHaveAttribute("aria-pressed", "false");
      await userEvent.click(screen.getByRole("button", { name: "記録する" }));
      expect(recordEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          values: [
            { fieldId: "b1", value: "", unit: "" },
            { fieldId: "f3", value: "", unit: "分" },
          ],
        }),
        1,
      );
    });

    it("編集では今の値を選んだ状態にする", () => {
      render(
        <EntryForm
          tracker={habit}
          entry={{
            ...lastEntry,
            values: [{ fieldId: "b1", value: true, unit: null }],
          }}
          onDone={onDone}
        />,
      );
      const group = screen.getByRole("group", { name: "やった" });
      expect(
        within(group).getByRole("button", { name: "はい" }),
      ).toHaveAttribute("aria-pressed", "true");
    });

    it("前回の値に、はい・いいえを言葉で出す", () => {
      render(
        <EntryForm
          tracker={habit}
          lastEntry={{
            ...lastEntry,
            values: [{ fieldId: "b1", value: false, unit: null }],
          }}
          onDone={onDone}
        />,
      );
      expect(
        screen.getByRole("button", { name: /前回の値（いいえ \/ —）/ }),
      ).toBeInTheDocument();
    });
  });
});
