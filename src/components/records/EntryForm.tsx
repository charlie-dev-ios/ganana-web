"use client";

import { History } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { ChoiceButtons } from "@/components/common/ChoiceButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordEntry, reviseEntry } from "@/lib/records/actions";
import { BOOLEAN_OPTIONS } from "@/lib/records/field-type";
import { formatValue } from "@/lib/records/format";
import {
  browserTimezone,
  toDateTimeLocal,
  toOffsetIso,
} from "@/lib/records/input-time";
import { MAX_BATCH } from "@/lib/records/schemas";
import type { Entry, Tracker } from "@/lib/records/types";

interface EntryFormProps {
  tracker: Pick<Tracker, "id" | "fields">;
  /** 前回の記録。「前回の値」で使う */
  lastEntry?: Entry;
  /** 埋め戻す日付。指定すると、その日の今の時刻を初期値にする */
  defaultDate?: string;
  /** 編集する記録（最新バージョン）。指定すると編集になる */
  entry?: Entry;
  onDone: (message: string) => void;
}

interface ValueState {
  /** 数値は入力中の文字列、はい・いいえは真偽値。未入力は空文字 */
  value: string | boolean;
  unit: string;
}

export function EntryForm({
  tracker,
  lastEntry,
  defaultDate,
  entry,
  onDone,
}: EntryFormProps) {
  // 編集では記録したときのタイムゾーンを保つ。新しい記録はブラウザのタイムゾーン
  const [timezone] = useState(() => entry?.timezone ?? browserTimezone());
  const [values, setValues] = useState<Record<string, ValueState>>(() =>
    initialValues(tracker, entry),
  );
  const [occurredAt, setOccurredAt] = useState(() =>
    initialDateTime(timezone, entry, defaultDate),
  );
  const [count, setCount] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function setValue(fieldId: string, patch: Partial<ValueState>) {
    setValues((prev) => ({
      ...prev,
      [fieldId]: { ...prev[fieldId], ...patch },
    }));
  }

  function fillLast() {
    if (lastEntry) setValues(initialValues(tracker, lastEntry));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      occurredAt: toOffsetIso(occurredAt, timezone),
      timezone,
      values: tracker.fields.map((field) => ({
        fieldId: field.id,
        value: values[field.id].value,
        unit: values[field.id].unit,
      })),
    };
    startTransition(async () => {
      if (entry) {
        const result = await reviseEntry({
          entryId: entry.entryId,
          baseVersion: entry.version,
          ...payload,
        });
        if (!result.ok) return setError(result.error);
        onDone("記録を更新しました");
      } else {
        const result = await recordEntry(
          { trackerId: tracker.id, ...payload },
          Number(count),
        );
        if (!result.ok) return setError(result.error);
        onDone(`${result.data.count} 件を記録しました`);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {lastEntry && !entry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={fillLast}
        >
          <History aria-hidden="true" />
          前回の値（
          {tracker.fields
            .map((f) => {
              const v = lastEntry.values.find((x) => x.fieldId === f.id);
              return v ? formatValue(v.value, v.unit) : "—";
            })
            .join(" / ")}
          ）
        </Button>
      )}

      {tracker.fields.map((field) =>
        field.type === "boolean" ? (
          <div key={field.id} className="flex flex-col gap-1.5">
            <span
              id={`value-${field.id}`}
              className="text-sm leading-none font-medium"
            >
              {field.name}
            </span>
            <ChoiceButtons
              labelledBy={`value-${field.id}`}
              options={BOOLEAN_OPTIONS}
              value={
                typeof values[field.id].value === "boolean"
                  ? (values[field.id].value as boolean)
                  : null
              }
              onChange={(v) => setValue(field.id, { value: v ?? "" })}
              clearable
            />
          </div>
        ) : (
          <div key={field.id} className="grid grid-cols-[1fr_6rem] gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`value-${field.id}`}>{field.name}</Label>
              <Input
                id={`value-${field.id}`}
                inputMode="decimal"
                autoComplete="off"
                value={String(values[field.id].value)}
                onChange={(e) => setValue(field.id, { value: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor={`unit-${field.id}`}
                className="text-muted-foreground"
              >
                単位
              </Label>
              <Input
                id={`unit-${field.id}`}
                aria-label={`${field.name}の単位`}
                autoComplete="off"
                value={values[field.id].unit}
                onChange={(e) => setValue(field.id, { unit: e.target.value })}
              />
            </div>
          </div>
        ),
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="occurred-at">日時</Label>
        <Input
          id="occurred-at"
          type="datetime-local"
          required
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          タイムゾーン: {timezone}
        </p>
      </div>

      {!entry && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="count">件数</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={MAX_BATCH}
            required
            className="w-24"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            同じ値の記録をまとめて作ります（例: 同じ重量・回数の 3 セット）
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {entry ? "保存する" : "記録する"}
      </Button>
    </form>
  );
}

function initialValues(
  tracker: Pick<Tracker, "fields">,
  entry?: Entry,
): Record<string, ValueState> {
  return Object.fromEntries(
    tracker.fields.map((field) => {
      const v = entry?.values.find((x) => x.fieldId === field.id);
      return [
        field.id,
        { value: v?.value ?? "", unit: v?.unit ?? field.unit ?? "" },
      ];
    }),
  );
}

function initialDateTime(timezone: string, entry?: Entry, date?: string) {
  if (entry) return toDateTimeLocal(entry.occurredAt, timezone);
  const now = toDateTimeLocal(new Date(), timezone);
  return date ? `${date}${now.slice(10)}` : now;
}
