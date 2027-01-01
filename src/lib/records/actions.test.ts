import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import {
  argsOf,
  createSupabaseMock,
  type MockResponse,
} from "@/test/supabase-mock";
import {
  addField,
  createTracker,
  deleteEntry,
  deleteField,
  moveField,
  recordEntry,
  reviseEntry,
  setTrackerArchived,
  updateField,
} from "./actions";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const TRACKER_ID = "22222222-2222-4222-8222-222222222222";
const FIELD_A = "11111111-1111-4111-8111-111111111111";
const FIELD_B = "33333333-3333-4333-8333-333333333333";
const ENTRY_ID = "44444444-4444-4444-8444-444444444444";

function useSupabase(
  respond: Parameters<typeof createSupabaseMock>[0] = () => ({}),
) {
  const mock = createSupabaseMock(respond);
  vi.mocked(createClient).mockResolvedValue(
    mock.client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return mock;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createTracker", () => {
  const input = {
    name: "ベンチプレス",
    cadence: "daily",
    fields: [
      { name: "重量", unit: "kg" },
      { name: "回数", unit: "" },
    ],
  };

  it("記録項目と、並び順をつけたフィールドを作る", async () => {
    const { calls } = useSupabase(({ table, ops }) =>
      table === "trackers" && ops[0][0] === "insert"
        ? { data: { id: TRACKER_ID } }
        : {},
    );

    const result = await createTracker(input);

    expect(result).toEqual({ ok: true, data: { id: TRACKER_ID } });
    expect(argsOf(calls[0], "insert")).toEqual([
      { name: "ベンチプレス", cadence: "daily" },
    ]);
    expect(calls[1].table).toBe("tracker_fields");
    expect(argsOf(calls[1], "insert")).toEqual([
      [
        {
          tracker_id: TRACKER_ID,
          name: "重量",
          unit: "kg",
          type: "number",
          position: 0,
        },
        {
          tracker_id: TRACKER_ID,
          name: "回数",
          unit: null,
          type: "number",
          position: 1,
        },
      ],
    ]);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("はい・いいえのフィールドを、単位なしで作る", async () => {
    const { calls } = useSupabase(({ table, ops }) =>
      table === "trackers" && ops[0][0] === "insert"
        ? { data: { id: TRACKER_ID } }
        : {},
    );

    await createTracker({
      name: "ストレッチ",
      cadence: "daily",
      fields: [{ name: "やった", unit: "", type: "boolean" }],
    });

    expect(argsOf(calls[1], "insert")).toEqual([
      [
        {
          tracker_id: TRACKER_ID,
          name: "やった",
          unit: null,
          type: "boolean",
          position: 0,
        },
      ],
    ]);
  });

  it("入力が不正なら書き込まずにエラーを返す", async () => {
    const { calls } = useSupabase();
    const result = await createTracker({ ...input, fields: [] });
    expect(result).toEqual({
      ok: false,
      error: "フィールドを 1 つ以上追加してください",
    });
    expect(calls).toHaveLength(0);
  });

  it("フィールドを作れなければ、作った記録項目を消す", async () => {
    const { calls } = useSupabase(({ table, ops }) => {
      if (table === "trackers" && ops[0][0] === "insert")
        return { data: { id: TRACKER_ID } };
      if (table === "tracker_fields") return { error: { message: "failed" } };
      return {};
    });

    const result = await createTracker(input);

    expect(result.ok).toBe(false);
    expect(calls[2].table).toBe("trackers");
    expect(calls[2].ops[0][0]).toBe("delete");
    expect(argsOf(calls[2], "eq")).toEqual(["id", TRACKER_ID]);
  });
});

describe("setTrackerArchived", () => {
  it("アーカイブした日時を設定する", async () => {
    const { calls } = useSupabase();
    await setTrackerArchived(TRACKER_ID, true);
    const [values] = argsOf(calls[0], "update") as [{ archived_at: string }];
    expect(values.archived_at).toEqual(expect.any(String));
  });

  it("アーカイブを解除する", async () => {
    const { calls } = useSupabase();
    await setTrackerArchived(TRACKER_ID, false);
    expect(argsOf(calls[0], "update")).toEqual([{ archived_at: null }]);
  });
});

describe("addField", () => {
  it("型を指定してフィールドを末尾に追加する", async () => {
    const { calls } = useSupabase(({ ops }) =>
      ops[0][0] === "select" ? { data: [{ id: FIELD_A }] } : {},
    );
    const result = await addField(TRACKER_ID, {
      name: "やった",
      unit: "",
      type: "boolean",
    });
    expect(result).toEqual({ ok: true, data: undefined });
    expect(argsOf(calls[1], "insert")).toEqual([
      {
        tracker_id: TRACKER_ID,
        name: "やった",
        unit: null,
        type: "boolean",
        position: 1,
      },
    ]);
  });
});

describe("updateField", () => {
  it("名前と単位だけを変える（型は変えない）", async () => {
    const { calls } = useSupabase();
    await updateField(FIELD_A, { name: "朝の体重", unit: "kg", type: "x" });
    expect(argsOf(calls[0], "update")).toEqual([
      { name: "朝の体重", unit: "kg" },
    ]);
  });
});

describe("deleteField", () => {
  it("最後の 1 つのフィールドは削除できない", async () => {
    const { rpc } = useSupabase(({ table }) =>
      table === "tracker_fields"
        ? { data: [{ id: FIELD_A, tracker_id: TRACKER_ID }] }
        : {},
    );
    const result = await deleteField(TRACKER_ID, FIELD_A);
    expect(result.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("delete_field を通して削除する", async () => {
    const { rpc } = useSupabase(({ table }) =>
      table === "tracker_fields"
        ? { data: [{ id: FIELD_A }, { id: FIELD_B }] }
        : {},
    );
    rpc.mockResolvedValue({ data: null, error: null });
    const result = await deleteField(TRACKER_ID, FIELD_A);
    expect(result).toEqual({ ok: true, data: undefined });
    expect(rpc).toHaveBeenCalledWith("delete_field", { p_field_id: FIELD_A });
  });
});

describe("moveField", () => {
  it("隣のフィールドと並び順を入れ替える", async () => {
    const responses: MockResponse[] = [
      { data: [{ id: FIELD_A }, { id: FIELD_B }] },
    ];
    const { calls } = useSupabase(() => responses.shift() ?? {});
    await moveField(TRACKER_ID, FIELD_B, "up");
    const updates = calls
      .filter((c) => c.ops[0][0] === "update")
      .map((c) => [argsOf(c, "update")?.[0], argsOf(c, "eq")?.[1]]);
    expect(updates).toEqual([
      [{ position: 0 }, FIELD_B],
      [{ position: 1 }, FIELD_A],
    ]);
  });
});

describe("recordEntry", () => {
  const input = {
    trackerId: TRACKER_ID,
    occurredAt: "2026-12-09T07:00:00+09:00",
    timezone: "Asia/Tokyo",
    values: [
      { fieldId: FIELD_A, value: "60.0", unit: "kg" },
      { fieldId: FIELD_B, value: "", unit: "回" },
    ],
  };

  it("値を文字列のまま record_entry に渡す", async () => {
    const { rpc } = useSupabase();
    rpc.mockResolvedValue({ data: ENTRY_ID, error: null });

    const result = await recordEntry(input, 1);

    expect(result).toEqual({ ok: true, data: { count: 1 } });
    expect(rpc).toHaveBeenCalledWith("record_entry", {
      p_tracker_id: TRACKER_ID,
      p_occurred_at: "2026-12-09T07:00:00+09:00",
      p_timezone: "Asia/Tokyo",
      p_values: [{ field_id: FIELD_A, value: "60.0", unit: "kg" }],
    });
  });

  it("はい・いいえの値は真偽値のまま渡す", async () => {
    const { rpc } = useSupabase();
    rpc.mockResolvedValue({ data: ENTRY_ID, error: null });

    await recordEntry(
      { ...input, values: [{ fieldId: FIELD_A, value: false, unit: "" }] },
      1,
    );

    expect(rpc).toHaveBeenCalledWith(
      "record_entry",
      expect.objectContaining({
        p_values: [{ field_id: FIELD_A, value: false, unit: null }],
      }),
    );
  });

  it("指定した件数の記録をまとめて作る", async () => {
    const { rpc } = useSupabase();
    rpc.mockResolvedValue({ data: ENTRY_ID, error: null });
    const result = await recordEntry(input, 3);
    expect(result).toEqual({ ok: true, data: { count: 3 } });
    expect(rpc).toHaveBeenCalledTimes(3);
  });

  it("途中で失敗したら、作れた件数を伝える", async () => {
    const { rpc } = useSupabase();
    rpc
      .mockResolvedValueOnce({ data: ENTRY_ID, error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { code: "PT422", message: "x" },
      });
    const result = await recordEntry(input, 3);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain("1 件");
  });
});

describe("reviseEntry", () => {
  it("他で更新されていたら、読み込み直すよう伝える", async () => {
    const { rpc } = useSupabase();
    rpc.mockResolvedValue({
      data: null,
      error: { code: "PT409", message: "conflict" },
    });
    const result = await reviseEntry({
      entryId: ENTRY_ID,
      baseVersion: 1,
      occurredAt: "2026-12-09T07:00:00+09:00",
      timezone: "Asia/Tokyo",
      values: [{ fieldId: FIELD_A, value: "61", unit: "kg" }],
    });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain("読み込み直して");
  });
});

describe("deleteEntry", () => {
  it("もとにしたバージョンを渡して削除する", async () => {
    const { rpc } = useSupabase();
    rpc.mockResolvedValue({ data: 2, error: null });
    const result = await deleteEntry(ENTRY_ID, 1);
    expect(result).toEqual({ ok: true, data: undefined });
    expect(rpc).toHaveBeenCalledWith("delete_entry", {
      p_entry_id: ENTRY_ID,
      p_base_version: 1,
    });
  });
});
