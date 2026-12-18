import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Entry, Field } from "@/lib/records/types";
import { EntryList } from "./EntryList";

const fields: Field[] = [
  { id: "f1", name: "重量", type: "number", unit: "kg", position: 0 },
  { id: "f2", name: "回数", type: "number", unit: null, position: 1 },
];

function entry(
  id: string,
  occurredAt: string,
  localDate: string,
  version = 1,
): Entry {
  return {
    id: `v-${id}`,
    entryId: id,
    version,
    occurredAt,
    timezone: "Asia/Tokyo",
    localDate,
    source: "manual",
    deleted: false,
    createdAt: occurredAt,
    values: [
      { fieldId: "f1", value: "60.0", unit: "kg" },
      { fieldId: "f2", value: "10", unit: null },
    ],
  };
}

describe("EntryList", () => {
  const entries = [
    entry("c", "2026-12-09T08:00:00+09:00", "2026-12-09", 2),
    entry("b", "2026-12-08T07:10:00+09:00", "2026-12-08"),
    entry("a", "2026-12-08T07:00:00+09:00", "2026-12-08"),
  ];

  it("日ごとに新しい順にまとめ、その日の中では古い順に番号をつける", () => {
    render(
      <EntryList
        trackerId="t1"
        fields={fields}
        entries={entries}
        viewerTimezone="Asia/Tokyo"
      />,
    );
    const days = screen.getAllByRole("listitem", { name: /^\d+\/\d+/ });
    expect(days.map((d) => d.getAttribute("aria-label"))).toEqual([
      "12/9(水)",
      "12/8(火)",
    ]);
    const links = within(days[1]).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual([
      expect.stringContaining("#1"),
      expect.stringContaining("#2"),
    ]);
    expect(links[0]).toHaveAttribute("href", "/trackers/t1/entries/a");
  });

  it("値を入力された桁のまま、単位とともに表示する", () => {
    render(
      <EntryList
        trackerId="t1"
        fields={fields}
        entries={entries}
        viewerTimezone="Asia/Tokyo"
      />,
    );
    expect(screen.getAllByText("60.0 kg")).toHaveLength(3);
  });

  it("編集されたことのある記録に印をつける", () => {
    render(
      <EntryList
        trackerId="t1"
        fields={fields}
        entries={entries}
        viewerTimezone="Asia/Tokyo"
      />,
    );
    expect(screen.getAllByText("編集済み")).toHaveLength(1);
  });

  it("閲覧しているタイムゾーンと違えば、記録したタイムゾーンを示す", () => {
    render(
      <EntryList
        trackerId="t1"
        fields={fields}
        entries={entries}
        viewerTimezone="UTC"
      />,
    );
    expect(screen.getAllByText("Asia/Tokyo")).toHaveLength(3);
  });

  it("はい・いいえの値を言葉で表示する", () => {
    render(
      <EntryList
        trackerId="t1"
        fields={[
          {
            id: "b1",
            name: "やった",
            type: "boolean",
            unit: null,
            position: 0,
          },
        ]}
        entries={[
          {
            ...entry("a", "2026-12-08T07:00:00+09:00", "2026-12-08"),
            values: [{ fieldId: "b1", value: false, unit: null }],
          },
        ]}
        viewerTimezone="Asia/Tokyo"
      />,
    );
    expect(screen.getByText("いいえ")).toBeInTheDocument();
  });
});
